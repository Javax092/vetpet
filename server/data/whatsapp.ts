import { MessageDirection, MessageStatus, Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { AppError } from "@/server/errors";
import { sendWhatsAppMessageWithConfig, testWhatsAppConnection } from "@/server/integrations/whatsapp-client";
import { decryptSecret, encryptSecret, isEncryptedSecret } from "@/server/security/secret-box";
import { whatsappConfigSchema, whatsappTestMessageSchema } from "@/server/validation/whatsapp";

type LogStatus = "success" | "warning" | "error";

function maskToken(value?: string | null) {
  if (!value) return "Nao configurado";
  if (value.length <= 8) return "********";
  return `${value.slice(0, 4)}••••••${value.slice(-4)}`;
}

function detectStatus(config: {
  clinicPhone: string | null;
  phoneNumberId: string | null;
  accessToken: string | null;
  verifyToken: string | null;
  hasAppSecret: boolean;
  lastLog?: { event: string; statusCode: number | null } | null;
}) {
  if (!config.clinicPhone && !config.phoneNumberId && !config.accessToken && !config.verifyToken) {
    return {
      label: "Nao configurado",
      tone: "unconfigured" as const,
      helper: "Configure para ativar."
    };
  }

  if (!config.clinicPhone || !config.phoneNumberId || !config.accessToken) {
    return {
      label: "Credenciais incompletas",
      tone: "warning" as const,
      helper: "Preencha numero da clinica, Phone Number ID e Access Token."
    };
  }

  if (!config.verifyToken) {
    return {
      label: "Webhook pendente",
      tone: "warning" as const,
      helper: "Defina o Verify Token e valide a URL no painel da Meta."
    };
  }

  if (config.lastLog?.event === "connection_test_failed" || (config.lastLog?.statusCode && config.lastLog.statusCode >= 400)) {
    return {
      label: "Erro na conexao",
      tone: "offline" as const,
      helper: "A clinica ja configurou o canal, mas o ultimo teste falhou."
    };
  }

  if (config.lastLog?.event === "connection_test_succeeded" || config.lastLog?.event === "test_message_sent") {
    return {
      label: "Conectado",
      tone: "healthy" as const,
      helper: "O ultimo teste real passou."
    };
  }

  return {
    label: "Webhook pendente",
    tone: "warning" as const,
    helper: config.hasAppSecret ? "Valide a URL do webhook e rode um teste real." : "A URL ja pode ser copiada, mas ainda falta validar o fluxo na Meta."
  };
}

export async function recordWhatsAppLog(businessId: string, event: string, payload: unknown, statusCode?: number | null) {
  return prisma.whatsAppLog.create({
    data: {
      businessId,
      event,
      payload: payload as object,
      statusCode: statusCode ?? null
    }
  });
}

export async function getWhatsAppWorkspace(businessId: string) {
  const business = await prisma.business.findUnique({
    where: { id: businessId },
    include: {
      webhookCredentials: true,
      whatsappLogs: {
        orderBy: { createdAt: "desc" },
        take: 10
      }
    }
  });

  if (!business) {
    throw new AppError("Empresa nao encontrada.", 404);
  }

  const recentConversations = await prisma.conversation.findMany({
    where: { businessId },
    include: {
      customer: true,
      messages: {
        orderBy: { createdAt: "desc" },
        take: 1
      }
    },
    orderBy: { updatedAt: "desc" },
    take: 6
  });

  const lastRelevantLog =
    business.whatsappLogs.find((log) => ["connection_test_succeeded", "connection_test_failed", "test_message_sent", "test_message_failed"].includes(log.event))
    ?? business.whatsappLogs[0]
    ?? null;
  const accessToken = decryptSecret(business.webhookCredentials?.accessToken);
  const status = detectStatus({
    clinicPhone: business.whatsappPhone,
    phoneNumberId: business.webhookCredentials?.phoneNumberId ?? null,
    accessToken,
    verifyToken: business.webhookCredentials?.verifyToken ?? null,
    hasAppSecret: Boolean(business.webhookCredentials?.appSecret),
    lastLog: lastRelevantLog
  });

  return {
    business,
    status,
    checklist: [
      {
        label: "Numero da clinica",
        done: Boolean(business.whatsappPhone),
        helper: business.whatsappPhone || "Informe o numero principal usado pela clinica."
      },
      {
        label: "Credenciais Meta",
        done: Boolean(business.webhookCredentials?.phoneNumberId && accessToken),
        helper: business.webhookCredentials?.phoneNumberId ? "Phone Number ID e token salvos." : "Preencha Phone Number ID e Access Token."
      },
      {
        label: "Webhook",
        done: Boolean(business.webhookCredentials?.verifyToken),
        helper: business.webhookCredentials?.verifyToken ? "URL pronta para copiar e validar." : "Defina o Verify Token para liberar o webhook."
      },
      {
        label: "Teste real",
        done: status.label === "Conectado",
        helper: status.label === "Conectado" ? "O ultimo teste passou." : "Rode o teste de conexao depois de salvar."
      }
    ],
    webhookUrl: `${process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") || "http://localhost:3000"}/api/webhooks/whatsapp?business=${business.slug}`,
    maskedAccessToken: maskToken(accessToken),
    config: {
      clinicPhone: business.whatsappPhone ?? "",
      phoneNumberId: business.webhookCredentials?.phoneNumberId ?? "",
      accessToken: "",
      verifyToken: business.webhookCredentials?.verifyToken ?? "",
      appSecret: business.webhookCredentials?.appSecret ?? ""
    },
    logs: business.whatsappLogs.map((log) => ({
      id: log.id,
      event: log.event,
      statusCode: log.statusCode,
      createdAt: log.createdAt,
      status:
        log.statusCode && log.statusCode >= 400
          ? ("error" as LogStatus)
          : log.event.includes("failed")
            ? ("error" as LogStatus)
            : log.event.includes("pending")
              ? ("warning" as LogStatus)
              : ("success" as LogStatus)
    })),
    recentConversations
  };
}

export async function saveWhatsAppConfig(businessId: string, input: unknown) {
  const parsed = whatsappConfigSchema.parse(input);
  const current = await prisma.webhookCredential.findUnique({
    where: { businessId }
  });
  const currentAccessToken = decryptSecret(current?.accessToken);
  const accessToken = parsed.accessToken?.trim() || currentAccessToken || "";

  if (!accessToken || accessToken.length < 20) {
    throw new AppError("Informe um Access Token valido.", 400);
  }

  const encryptedAccessToken = parsed.accessToken?.trim()
    ? encryptSecret(accessToken)
    : current?.accessToken && isEncryptedSecret(current.accessToken)
      ? current.accessToken
      : encryptSecret(accessToken);

  const result = await prisma.$transaction(async (tx) => {
    const business = await tx.business.update({
      where: { id: businessId },
      data: { whatsappPhone: parsed.clinicPhone }
    });

    const credentials = await tx.webhookCredential.upsert({
      where: { businessId },
      update: {
        phoneNumberId: parsed.phoneNumberId,
        accessToken: encryptedAccessToken,
        verifyToken: parsed.verifyToken,
        appSecret: parsed.appSecret
      },
      create: {
        businessId,
        phoneNumberId: parsed.phoneNumberId,
        accessToken: encryptedAccessToken,
        verifyToken: parsed.verifyToken,
        appSecret: parsed.appSecret
      }
    });

    return { business, credentials };
  });

  await recordWhatsAppLog(businessId, "config_saved", {
      clinicPhone: parsed.clinicPhone,
      phoneNumberId: parsed.phoneNumberId,
      verifyToken: parsed.verifyToken,
      accessTokenMasked: maskToken(accessToken),
      appSecretConfigured: Boolean(parsed.appSecret)
    }, 200);

  return result;
}

async function getRuntimeConfigOrThrow(businessId: string) {
  const business = await prisma.business.findUnique({
    where: { id: businessId },
    include: { webhookCredentials: true }
  });

  if (!business) {
    throw new AppError("Empresa nao encontrada.", 404);
  }

  const config = {
    clinicPhone: business.whatsappPhone,
    phoneNumberId: business.webhookCredentials?.phoneNumberId,
    accessToken: decryptSecret(business.webhookCredentials?.accessToken),
    verifyToken: business.webhookCredentials?.verifyToken,
    appSecret: business.webhookCredentials?.appSecret
  };

  if (!config.clinicPhone || !config.phoneNumberId || !config.accessToken || !config.verifyToken) {
    throw new AppError("Configuracao incompleta. Salve o canal antes de testar.", 400);
  }

  return config;
}

export async function runWhatsAppConnectionTest(businessId: string) {
  const config = await getRuntimeConfigOrThrow(businessId);

  try {
    const result = await testWhatsAppConnection({
      phoneNumberId: config.phoneNumberId!,
      accessToken: config.accessToken!
    });

    await recordWhatsAppLog(businessId, "connection_test_succeeded", result, 200);
    return result;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Falha ao testar conexao.";
    await recordWhatsAppLog(businessId, "connection_test_failed", { message }, 500);
    throw new AppError(`Erro na conexao: ${message}`, 400);
  }
}

export async function sendWhatsAppTestMessage(businessId: string, input: unknown) {
  const payload = typeof input === "object" && input !== null ? input : {};
  const parsed = whatsappTestMessageSchema.parse({ businessId, ...payload });
  const config = await getRuntimeConfigOrThrow(parsed.businessId);

  const conversation = await prisma.conversation.upsert({
    where: {
      id: `test-${parsed.businessId}-${parsed.to}`
    },
    update: {
      phone: parsed.to,
      lastMessageAt: new Date()
    },
    create: {
      id: `test-${parsed.businessId}-${parsed.to}`,
      businessId: parsed.businessId,
      phone: parsed.to,
      lastMessageAt: new Date()
    }
  });

  try {
    const result = await sendWhatsAppMessageWithConfig({
      phoneNumberId: config.phoneNumberId!,
      accessToken: config.accessToken!,
      to: parsed.to,
      body: parsed.body
    });

    await prisma.message.create({
      data: {
        conversationId: conversation.id,
        direction: MessageDirection.OUTBOUND,
        content: parsed.body,
        status: MessageStatus.SENT,
        externalId: result.messages?.[0]?.id ?? null,
        meta: result,
        sentAt: new Date()
      }
    });

    await recordWhatsAppLog(parsed.businessId, "test_message_sent", { to: parsed.to, body: parsed.body, result }, 200);
    return result;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Falha ao enviar mensagem.";
    await prisma.message.create({
      data: {
        conversationId: conversation.id,
        direction: MessageDirection.OUTBOUND,
        content: parsed.body,
        status: MessageStatus.FAILED,
        meta: { error: message }
      }
    });
    await recordWhatsAppLog(parsed.businessId, "test_message_failed", { to: parsed.to, body: parsed.body, message }, 500);
    throw new AppError(`Erro na conexao: ${message}`, 400);
  }
}

export async function getWhatsAppConfigBySlug(slug: string) {
  const business = await prisma.business.findUnique({
    where: { slug },
    include: { webhookCredentials: true }
  });

  if (!business) {
    throw new AppError("Workspace do webhook nao encontrado.", 404);
  }

  return business;
}

export async function registerIncomingWebhook(slug: string, payload: Record<string, unknown>) {
  const business = await getWhatsAppConfigBySlug(slug);
  const changes = Array.isArray(payload.entry) ? payload.entry : [];
  let processed = 0;

  for (const entry of changes) {
    const entryValue = entry as { changes?: Array<{ value?: { messages?: Array<Record<string, unknown>> } }> };
    for (const change of entryValue.changes ?? []) {
      const messages = change.value?.messages ?? [];
      for (const incoming of messages) {
        const from = typeof incoming.from === "string" ? incoming.from : "";
        const body =
          typeof incoming.text === "object" && incoming.text && "body" in incoming.text && typeof incoming.text.body === "string"
            ? incoming.text.body
            : "[mensagem sem texto]";

        if (!from) {
          continue;
        }

        const customer = await prisma.customer.findFirst({
          where: {
            businessId: business.id,
            phone: from
          }
        });

        const conversation = await prisma.conversation.upsert({
          where: {
            id: `${business.id}-${from}`
          },
          update: {
            customerId: customer?.id ?? undefined,
            phone: from,
            lastMessageAt: new Date()
          },
          create: {
            id: `${business.id}-${from}`,
            businessId: business.id,
            customerId: customer?.id,
            phone: from,
            lastMessageAt: new Date()
          }
        });

        await prisma.message.create({
          data: {
            conversationId: conversation.id,
            direction: MessageDirection.INBOUND,
            content: body,
            status: MessageStatus.DELIVERED,
            externalId: typeof incoming.id === "string" ? incoming.id : null,
            meta: incoming as Prisma.InputJsonValue
          }
        });

        processed += 1;
      }
    }
  }

  await recordWhatsAppLog(business.id, processed > 0 ? "webhook_received" : "webhook_pending", payload, 200);
  return { ok: true, processed };
}
