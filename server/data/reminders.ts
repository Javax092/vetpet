import { AppointmentStatus, MessageDirection, MessageStatus, ReminderStatus, ReminderType } from "@prisma/client";
import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { getSystemHealth } from "@/server/data/system-health";
import { recordWhatsAppLog } from "@/server/data/whatsapp";
import { AppError } from "@/server/errors";
import { sendWhatsAppMessageWithConfig } from "@/server/integrations/whatsapp-client";
import { enqueueReminder } from "@/server/queues/jobs";
import { decryptSecret } from "@/server/security/secret-box";
import { reminderSettingsSchema, type ReminderSettingsInput } from "@/server/validation/reminders";

const DEFAULT_TEMPLATE_24H =
  "Oi, {{tutor_nome}}. Passando para lembrar do atendimento de {{pet_nome}} na {{clinica_nome}} amanha, {{data}}, as {{hora}} para {{servico}}.";

const DEFAULT_TEMPLATE_2H =
  "Oi, {{tutor_nome}}. Este e o lembrete final do atendimento de {{pet_nome}} hoje, {{data}}, as {{hora}} na {{clinica_nome}} para {{servico}}.";

const PREVIEW_SAMPLE = {
  tutor_nome: "Marina Costa",
  pet_nome: "Luna",
  servico: "Consulta dermatologica",
  data: "28/05/2026",
  hora: "09:30",
  clinica_nome: "VetPet Centro"
};

type ReminderSettingsSnapshot = {
  automationEnabled: boolean;
  reminder24hEnabled: boolean;
  reminder2hEnabled: boolean;
  template24h: string;
  template2h: string;
  minimumSendTime: string;
  lastWorkerHeartbeatAt: Date | null;
};

type AppointmentReminderContext = Awaited<ReturnType<typeof getAppointmentReminderContext>>;

function defaultReminderSettings(): ReminderSettingsSnapshot {
  return {
    automationEnabled: false,
    reminder24hEnabled: true,
    reminder2hEnabled: true,
    template24h: DEFAULT_TEMPLATE_24H,
    template2h: DEFAULT_TEMPLATE_2H,
    minimumSendTime: "08:00",
    lastWorkerHeartbeatAt: null
  };
}

function hydrateReminderSettings(
  settings: {
    automationEnabled: boolean;
    reminder24hEnabled: boolean;
    reminder2hEnabled: boolean;
    template24h: string;
    template2h: string;
    minimumSendTime: string;
    lastWorkerHeartbeatAt: Date | null;
  } | null
) {
  return settings ?? defaultReminderSettings();
}

function hasReminderTransportConfig(context: AppointmentReminderContext) {
  return Boolean(
      context.business.whatsappPhone &&
      context.business.webhookCredentials?.phoneNumberId &&
      decryptSecret(context.business.webhookCredentials?.accessToken) &&
      context.business.webhookCredentials?.verifyToken
  );
}

function isAppointmentClosed(status: AppointmentStatus) {
  return (
    status === AppointmentStatus.CANCELLED ||
    status === AppointmentStatus.COMPLETED ||
    status === AppointmentStatus.NO_SHOW
  );
}

function getTimeZoneParts(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  }).formatToParts(date);

  const read = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((part) => part.type === type)?.value ?? "0");

  return {
    year: read("year"),
    month: read("month"),
    day: read("day"),
    hour: read("hour"),
    minute: read("minute"),
    second: read("second")
  };
}

function makeDateInTimeZone(timeZone: string, year: number, month: number, day: number, hour: number, minute: number) {
  const utcGuess = new Date(Date.UTC(year, month - 1, day, hour, minute, 0));
  const zoned = getTimeZoneParts(utcGuess, timeZone);
  const desired = Date.UTC(year, month - 1, day, hour, minute, 0);
  const actual = Date.UTC(zoned.year, zoned.month - 1, zoned.day, zoned.hour, zoned.minute, zoned.second);
  return new Date(utcGuess.getTime() + (desired - actual));
}

function renderReminderTemplate(template: string, tokens: Record<string, string>) {
  return template.replace(/\{\{\s*([a-z_]+)\s*\}\}/gi, (_full, rawKey: string) => tokens[rawKey] ?? "");
}

function formatReminderDate(date: Date, timeZone: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone,
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  }).format(date);
}

function formatReminderTime(date: Date, timeZone: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(date);
}

function buildReminderTokens(context: AppointmentReminderContext) {
  return {
    tutor_nome: context.customer.fullName,
    pet_nome: context.pet.name,
    servico: context.service.name,
    data: formatReminderDate(context.appointment.startsAt, context.business.timezone),
    hora: formatReminderTime(context.appointment.startsAt, context.business.timezone),
    clinica_nome: context.business.name
  };
}

function computeReminderSchedule(startsAt: Date, offsetMs: number, minimumSendTime: string, timeZone: string) {
  const initial = new Date(startsAt.getTime() - offsetMs);
  const safeParts = getTimeZoneParts(initial, timeZone);
  const [minimumHour, minimumMinute] = minimumSendTime.split(":").map(Number);

  let scheduledFor = initial;
  if (safeParts.hour < minimumHour || (safeParts.hour === minimumHour && safeParts.minute < minimumMinute)) {
    scheduledFor = makeDateInTimeZone(timeZone, safeParts.year, safeParts.month, safeParts.day, minimumHour, minimumMinute);
  }

  if (scheduledFor.getTime() >= startsAt.getTime()) {
    return { scheduledFor, allowed: false, reason: "Horario ajustado ultrapassa o horario do atendimento." };
  }

  return { scheduledFor, allowed: true as const };
}

async function getAppointmentReminderContext(businessId: string, appointmentId: string) {
  const appointment = await prisma.appointment.findFirst({
    where: { id: appointmentId, businessId },
    include: {
      business: {
        include: {
          webhookCredentials: true,
          reminderSettings: true
        }
      },
      customer: true,
      pet: true,
      service: true
    }
  });

  if (!appointment) {
    throw new AppError("Agendamento nao encontrado para lembrete.", 404);
  }

  return {
    appointment,
    business: appointment.business,
    customer: appointment.customer,
    pet: appointment.pet,
    service: appointment.service,
    settings: hydrateReminderSettings(appointment.business.reminderSettings)
  };
}

async function upsertReminderRecord(input: {
  businessId: string;
  appointmentId: string;
  type: ReminderType;
  status: ReminderStatus;
  scheduledFor: Date;
  payload: Prisma.InputJsonValue;
  errorMessage?: string | null;
}) {
  return prisma.reminder.upsert({
    where: {
      appointmentId_type: {
        appointmentId: input.appointmentId,
        type: input.type
      }
    },
    update: {
      status: input.status,
      scheduledFor: input.scheduledFor,
      payload: input.payload,
      errorMessage: input.errorMessage ?? null,
      sentAt: input.status === ReminderStatus.SENT ? new Date() : null,
      externalId: null
    },
    create: {
      businessId: input.businessId,
      appointmentId: input.appointmentId,
      type: input.type,
      status: input.status,
      scheduledFor: input.scheduledFor,
      payload: input.payload,
      errorMessage: input.errorMessage ?? null
    }
  });
}

async function queueReminderIfPossible(reminderId: string, scheduledFor: Date) {
  const delayMs = Math.max(scheduledFor.getTime() - Date.now(), 0);

  try {
    const job = await enqueueReminder(
      {
        reminderId,
        scheduledFor: scheduledFor.toISOString()
      },
      delayMs
    );

    if (!job) {
      return { queued: false as const, errorMessage: "Recursos automáticos indisponíveis. Configure o Redis para ativar mensagens e lembretes." };
    }

    return { queued: true as const, errorMessage: null };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Recursos automáticos indisponíveis.";
    return { queued: false as const, errorMessage: `Recursos automáticos indisponíveis: ${message}` };
  }
}

function workerHealth(lastHeartbeatAt: Date | null, redis: Awaited<ReturnType<typeof getSystemHealth>>["redis"]) {
  if (!redis.configured) {
    return { label: "Recursos automáticos indisponíveis", tone: "unconfigured" as const, helper: "Configure os recursos automáticos em Sistema para ativar mensagens e lembretes." };
  }

  if (!redis.online) {
    return { label: "Recursos automáticos indisponíveis", tone: "offline" as const, helper: "Mensagens automáticas indisponíveis. O painel continua funcionando." };
  }

  if (!lastHeartbeatAt) {
    return { label: "Pendente", tone: "warning" as const, helper: "Motor apto, aguardando o primeiro processamento de lembretes." };
  }

  const fresh = Date.now() - lastHeartbeatAt.getTime() < 15 * 60_000;
  return fresh
    ? { label: "Saudavel", tone: "healthy" as const, helper: "Lembretes processados recentemente." }
    : { label: "Sem atividade", tone: "warning" as const, helper: "O motor responde, mas não processa lembretes há mais de 15 minutos." };
}

export async function saveReminderSettings(businessId: string, input: unknown) {
  const parsed = reminderSettingsSchema.parse(input);

  const settings = await prisma.reminderSettings.upsert({
    where: { businessId },
    update: parsed,
    create: {
      businessId,
      ...parsed
    }
  });

  await recordWhatsAppLog(
    businessId,
    "reminder_settings_saved",
    {
      automationEnabled: settings.automationEnabled,
      reminder24hEnabled: settings.reminder24hEnabled,
      reminder2hEnabled: settings.reminder2hEnabled,
      minimumSendTime: settings.minimumSendTime
    },
    200
  );

  if (!settings.automationEnabled) {
    await prisma.reminder.updateMany({
      where: {
        businessId,
        status: {
          in: [ReminderStatus.PENDING, ReminderStatus.SCHEDULED]
        }
      },
      data: {
        status: ReminderStatus.DISABLED,
        errorMessage: "Automacao desligada pela clinica."
      }
    });
  } else {
    if (!settings.reminder24hEnabled) {
      await prisma.reminder.updateMany({
        where: {
          businessId,
          type: ReminderType.H24,
          status: {
            in: [ReminderStatus.PENDING, ReminderStatus.SCHEDULED]
          }
        },
        data: {
          status: ReminderStatus.DISABLED,
          errorMessage: "Lembrete 24h desligado nas configuracoes."
        }
      });
    }

    if (!settings.reminder2hEnabled) {
      await prisma.reminder.updateMany({
        where: {
          businessId,
          type: ReminderType.H2,
          status: {
            in: [ReminderStatus.PENDING, ReminderStatus.SCHEDULED]
          }
        },
        data: {
          status: ReminderStatus.DISABLED,
          errorMessage: "Lembrete 2h desligado nas configuracoes."
        }
      });
    }
  }

  return settings;
}

export async function getReminderWorkspace(businessId: string) {
  const [business, health, recentReminders, logs] = await Promise.all([
    prisma.business.findUnique({
      where: { id: businessId },
      include: {
        webhookCredentials: true,
        reminderSettings: true
      }
    }),
    getSystemHealth(businessId),
    prisma.reminder.findMany({
      where: { businessId },
      orderBy: [{ sentAt: "desc" }, { scheduledFor: "asc" }],
      take: 18,
      include: {
        appointment: {
          include: {
            customer: true,
            pet: true,
            service: true
          }
        }
      }
    }),
    prisma.whatsAppLog.findMany({
      where: {
        businessId,
        event: {
          startsWith: "reminder_"
        }
      },
      orderBy: { createdAt: "desc" },
      take: 8
    })
  ]);

  if (!business) {
    throw new AppError("Empresa nao encontrada.", 404);
  }

  const settings = hydrateReminderSettings(business.reminderSettings);
  const transportReady = Boolean(
      business.whatsappPhone &&
      business.webhookCredentials?.phoneNumberId &&
      decryptSecret(business.webhookCredentials?.accessToken) &&
      business.webhookCredentials?.verifyToken
  );
  const automationStatus =
    !settings.automationEnabled
      ? { label: "Inativa", tone: "warning" as const, helper: "Ative a automacao para gerar novos lembretes ao salvar agendamentos." }
      : !transportReady
        ? { label: "Pendente", tone: "warning" as const, helper: "A automacao esta habilitada, mas o canal do WhatsApp ainda nao esta pronto." }
        : { label: "Ativa", tone: "healthy" as const, helper: "Novos agendamentos podem gerar lembretes automaticamente." };
  const workerStatus = workerHealth(settings.lastWorkerHeartbeatAt, health.redis);

  const checklist = [
    {
      label: "WhatsApp conectado",
      done: transportReady,
      helper: transportReady ? "Numero, token, Phone Number ID e verify token salvos." : "Conclua a configuracao do canal antes de automatizar envios."
    },
    {
      label: "Templates configurados",
      done: Boolean(settings.template24h.trim() && settings.template2h.trim()),
      helper: "Os textos aceitam tokens dinamicos para tutor, pet, servico, data, hora e nome da clinica."
    },
    {
      label: "Automacao ativa",
      done: settings.automationEnabled,
      helper: settings.automationEnabled ? "Novos agendamentos entram no fluxo de lembretes." : "Enquanto estiver inativa, o VetPet nao agenda novos disparos."
    },
    {
      label: "Motor de lembretes saudável",
      done: workerStatus.tone === "healthy",
      helper: workerStatus.helper
    }
  ];

  return {
    business: {
      id: business.id,
      name: business.name,
      timezone: business.timezone,
      whatsappPhone: business.whatsappPhone
    },
    status: automationStatus,
    workerStatus,
    settings: {
      automationEnabled: settings.automationEnabled,
      reminder24hEnabled: settings.reminder24hEnabled,
      reminder2hEnabled: settings.reminder2hEnabled,
      template24h: settings.template24h,
      template2h: settings.template2h,
      minimumSendTime: settings.minimumSendTime
    },
    preview: {
      sampleTokens: PREVIEW_SAMPLE,
      message24h: renderReminderTemplate(settings.template24h, PREVIEW_SAMPLE),
      message2h: renderReminderTemplate(settings.template2h, PREVIEW_SAMPLE)
    },
    checklist,
    stats: {
      sent: recentReminders.filter((item) => item.status === ReminderStatus.SENT).length,
      pending: recentReminders.filter((item) => item.status === ReminderStatus.PENDING || item.status === ReminderStatus.SCHEDULED).length,
      failed: recentReminders.filter((item) => item.status === ReminderStatus.FAILED).length
    },
    pendingReminders: recentReminders
      .filter((item) => item.status === ReminderStatus.PENDING || item.status === ReminderStatus.SCHEDULED)
      .slice(0, 6),
    recentSentReminders: recentReminders.filter((item) => item.status === ReminderStatus.SENT).slice(0, 6),
    recentErrors: recentReminders.filter((item) => item.status === ReminderStatus.FAILED || item.status === ReminderStatus.SKIPPED).slice(0, 6),
    logs
  };
}

export async function scheduleAppointmentReminders(businessId: string, appointmentId: string) {
  const context = await getAppointmentReminderContext(businessId, appointmentId);
  const tokens = buildReminderTokens(context);
  const transportReady = hasReminderTransportConfig(context);
  const definitions = [
    {
      type: ReminderType.H24,
      label: "24h",
      enabled: context.settings.automationEnabled && context.settings.reminder24hEnabled,
      template: context.settings.template24h,
      offsetMs: 24 * 60 * 60 * 1000
    },
    {
      type: ReminderType.H2,
      label: "2h",
      enabled: context.settings.automationEnabled && context.settings.reminder2hEnabled,
      template: context.settings.template2h,
      offsetMs: 2 * 60 * 60 * 1000
    }
  ];

  const results = [];

  for (const definition of definitions) {
    const computed = computeReminderSchedule(
      context.appointment.startsAt,
      definition.offsetMs,
      context.settings.minimumSendTime,
      context.business.timezone
    );
    const body = renderReminderTemplate(definition.template, tokens);
    const payload = {
      body,
      to: context.customer.phone,
      tokens,
      appointmentId: context.appointment.id,
      businessId,
      type: definition.type
    } satisfies Prisma.JsonObject;

    let status: ReminderStatus = ReminderStatus.PENDING;
    let errorMessage: string | null = null;

    if (!definition.enabled) {
      status = ReminderStatus.DISABLED;
      errorMessage = context.settings.automationEnabled
        ? `Lembrete ${definition.label} desativado nas configuracoes.`
        : "Automacao desativada para a clinica.";
    } else if (isAppointmentClosed(context.appointment.status)) {
      status = ReminderStatus.SKIPPED;
      errorMessage = "Atendimento cancelado ou encerrado, sem envio de lembrete.";
    } else if (!transportReady) {
      status = ReminderStatus.PENDING;
      errorMessage = "WhatsApp nao conectado para automacao.";
    } else if (!context.customer.phone) {
      status = ReminderStatus.SKIPPED;
      errorMessage = "Tutor sem telefone cadastrado.";
    } else if (!computed.allowed) {
      status = ReminderStatus.SKIPPED;
      errorMessage = computed.reason;
    } else if (computed.scheduledFor.getTime() <= Date.now()) {
      status = ReminderStatus.SKIPPED;
      errorMessage = "Janela do lembrete ja passou para este agendamento.";
    }

    const reminder = await upsertReminderRecord({
      businessId,
      appointmentId: context.appointment.id,
      type: definition.type,
      status,
      scheduledFor: computed.scheduledFor,
      payload,
      errorMessage
    });

    if (status === ReminderStatus.PENDING && transportReady) {
      const queue = await queueReminderIfPossible(reminder.id, computed.scheduledFor);
      if (queue.queued) {
        await prisma.reminder.update({
          where: { id: reminder.id },
          data: {
            status: ReminderStatus.SCHEDULED,
            errorMessage: null
          }
        });
        await recordWhatsAppLog(businessId, "reminder_queued", { reminderId: reminder.id, appointmentId, type: definition.type, scheduledFor: computed.scheduledFor }, 200);
        results.push({ type: definition.type, status: ReminderStatus.SCHEDULED });
        continue;
      }

      await prisma.reminder.update({
        where: { id: reminder.id },
        data: {
          status: ReminderStatus.PENDING,
          errorMessage: queue.errorMessage
        }
      });
      await recordWhatsAppLog(businessId, "reminder_queue_pending", { reminderId: reminder.id, appointmentId, type: definition.type, message: queue.errorMessage }, 202);
      results.push({ type: definition.type, status: ReminderStatus.PENDING });
      continue;
    }

    await recordWhatsAppLog(
      businessId,
      status === ReminderStatus.DISABLED ? "reminder_disabled" : status === ReminderStatus.SKIPPED ? "reminder_skipped" : "reminder_pending",
      { reminderId: reminder.id, appointmentId, type: definition.type, message: errorMessage },
      status === ReminderStatus.SKIPPED ? 409 : 202
    );
    results.push({ type: definition.type, status });
  }

  return results;
}

export async function syncAppointmentReminderState(businessId: string, appointmentId: string, status: AppointmentStatus) {
  if (isAppointmentClosed(status)) {
    await prisma.reminder.updateMany({
      where: {
        businessId,
        appointmentId,
        status: {
          in: [ReminderStatus.PENDING, ReminderStatus.SCHEDULED]
        }
      },
      data: {
        status: ReminderStatus.SKIPPED,
        errorMessage: "Atendimento cancelado ou encerrado antes do disparo."
      }
    });
    await recordWhatsAppLog(businessId, "reminder_skipped", { appointmentId, reason: "appointment_closed", status }, 200);
    return;
  }

  await scheduleAppointmentReminders(businessId, appointmentId);
}

export async function processReminderJob(input: { reminderId: string; scheduledFor?: string }) {
  const reminder = await prisma.reminder.findUnique({
    where: { id: input.reminderId },
    include: {
      appointment: {
        include: {
          business: {
            include: {
              webhookCredentials: true,
              reminderSettings: true
            }
          },
          customer: true,
          pet: true,
          service: true
        }
      }
    }
  });

  if (!reminder || !reminder.appointment) {
    return;
  }

  if (input.scheduledFor && reminder.scheduledFor.toISOString() !== input.scheduledFor) {
    return;
  }

  if (reminder.status === ReminderStatus.DISABLED || reminder.status === ReminderStatus.SKIPPED) {
    return;
  }

  const business = reminder.appointment.business;
  const settings = hydrateReminderSettings(business.reminderSettings);

  await prisma.reminderSettings.upsert({
    where: { businessId: business.id },
    update: { lastWorkerHeartbeatAt: new Date() },
    create: {
      businessId: business.id,
      ...settings,
      lastWorkerHeartbeatAt: new Date()
    }
  });

  if (!hasReminderTransportConfig({
    appointment: reminder.appointment,
    business,
    customer: reminder.appointment.customer,
    pet: reminder.appointment.pet,
    service: reminder.appointment.service,
    settings
  })) {
    await prisma.reminder.update({
      where: { id: reminder.id },
      data: {
        status: ReminderStatus.PENDING,
        errorMessage: "WhatsApp nao conectado para concluir o envio."
      }
    });
    return;
  }

  if (isAppointmentClosed(reminder.appointment.status)) {
    await prisma.reminder.update({
      where: { id: reminder.id },
      data: {
        status: ReminderStatus.SKIPPED,
        errorMessage: "Atendimento encerrado antes do disparo."
      }
    });
    await recordWhatsAppLog(business.id, "reminder_skipped", { reminderId: reminder.id, appointmentId: reminder.appointmentId, reason: "appointment_closed" }, 200);
    return;
  }

  if (reminder.status === ReminderStatus.SENT) {
    return;
  }

  const payload = reminder.payload as {
    body?: string;
    to?: string;
  };

  if (!payload.to || !payload.body) {
    await prisma.reminder.update({
      where: { id: reminder.id },
      data: {
        status: ReminderStatus.FAILED,
        errorMessage: "Payload do lembrete esta incompleto."
      }
    });
    await recordWhatsAppLog(business.id, "reminder_failed", { reminderId: reminder.id, appointmentId: reminder.appointmentId, message: "Payload incompleto" }, 422);
    return;
  }

  const conversation = await prisma.conversation.upsert({
    where: {
      id: `${business.id}-${payload.to}`
    },
    update: {
      customerId: reminder.appointment.customerId,
      phone: payload.to,
      lastMessageAt: new Date()
    },
    create: {
      id: `${business.id}-${payload.to}`,
      businessId: business.id,
      customerId: reminder.appointment.customerId,
      phone: payload.to,
      lastMessageAt: new Date()
    }
  });

  try {
    const accessToken = decryptSecret(business.webhookCredentials!.accessToken);
    if (!accessToken) {
      throw new AppError("Token do WhatsApp indisponivel para envio.", 500, false);
    }

    const result = await sendWhatsAppMessageWithConfig({
      phoneNumberId: business.webhookCredentials!.phoneNumberId!,
      accessToken,
      to: payload.to,
      body: payload.body
    });

    await prisma.message.create({
      data: {
        conversationId: conversation.id,
        direction: MessageDirection.OUTBOUND,
        content: payload.body,
        status: MessageStatus.SENT,
        externalId: result.messages?.[0]?.id ?? null,
        meta: result,
        sentAt: new Date()
      }
    });

    await prisma.reminder.update({
      where: { id: reminder.id },
      data: {
        status: ReminderStatus.SENT,
        sentAt: new Date(),
        errorMessage: null,
        externalId: result.messages?.[0]?.id ?? null
      }
    });
    await recordWhatsAppLog(business.id, "reminder_sent", { reminderId: reminder.id, appointmentId: reminder.appointmentId, type: reminder.type, result }, 200);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Falha ao enviar lembrete.";

    await prisma.message.create({
      data: {
        conversationId: conversation.id,
        direction: MessageDirection.OUTBOUND,
        content: payload.body,
        status: MessageStatus.FAILED,
        meta: { error: message, reminderId: reminder.id }
      }
    });

    await prisma.reminder.update({
      where: { id: reminder.id },
      data: {
        status: ReminderStatus.FAILED,
        errorMessage: message
      }
    });
    await recordWhatsAppLog(business.id, "reminder_failed", { reminderId: reminder.id, appointmentId: reminder.appointmentId, message }, 500);
    throw error;
  }
}
