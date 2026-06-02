import {
  AppointmentStatus,
  CustomerRetentionStatus,
  ReturnCampaignLogStatus
} from "@prisma/client";
import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { AppError } from "@/server/errors";
import { sendWhatsAppMessageWithConfig } from "@/server/integrations/whatsapp-client";
import { enqueueReturnCampaign } from "@/server/queues/jobs";
import { decryptSecret } from "@/server/security/secret-box";
import { createPetTimelineEvent } from "@/server/data/pet-timeline";
import { PetTimelineEventType } from "@prisma/client";

export type RetentionFilters = {
  species?: string;
  serviceId?: string;
  professionalId?: string;
  range?: "30" | "60" | "90" | "120";
};

const RETURN_TEMPLATE =
  "Olá {{nome}}.\n\nPercebemos que {{pet}} não visita nossa clínica há algum tempo.\n\nGostaria de agendar um retorno?";

function daysBetween(date: Date | null) {
  if (!date) return 999;
  return Math.max(0, Math.floor((Date.now() - date.getTime()) / 86_400_000));
}

export function calculateRetentionScore(daysInactive: number) {
  if (daysInactive <= 15) return 95;
  if (daysInactive <= 30) return 85;
  if (daysInactive <= 60) return 70;
  if (daysInactive <= 90) return 50;
  if (daysInactive <= 120) return 30;
  return 15;
}

export function calculateRetentionStatus(daysInactive: number) {
  if (daysInactive <= 30) return CustomerRetentionStatus.ACTIVE;
  if (daysInactive <= 60) return CustomerRetentionStatus.ATTENTION;
  if (daysInactive <= 120) return CustomerRetentionStatus.INACTIVE;
  return CustomerRetentionStatus.LOST;
}

function rangeWhere(range?: RetentionFilters["range"]) {
  if (range === "30") return { gte: 30, lt: 60 };
  if (range === "60") return { gte: 60, lt: 90 };
  if (range === "90") return { gte: 90, lt: 120 };
  if (range === "120") return { gte: 120 };
  return undefined;
}

function renderReturnMessage(tokens: { nome: string; pet: string }) {
  return RETURN_TEMPLATE.replace("{{nome}}", tokens.nome).replace("{{pet}}", tokens.pet);
}

export async function recalculateCustomerRetention(businessId: string) {
  const pets = await prisma.pet.findMany({
    where: { businessId, customer: { isActive: true } },
    include: {
      customer: true,
      appointments: {
        where: {
          status: { notIn: [AppointmentStatus.CANCELLED, AppointmentStatus.NO_SHOW] }
        },
        include: { service: true, professional: true },
        orderBy: { startsAt: "desc" },
        take: 1
      }
    }
  });

  const results = [];
  for (const pet of pets) {
    const lastVisitAt = pet.appointments[0]?.startsAt ?? null;
    const daysInactive = daysBetween(lastVisitAt);
    const score = calculateRetentionScore(daysInactive);
    const status = calculateRetentionStatus(daysInactive);

    const retention = await prisma.customerRetention.upsert({
      where: {
        businessId_customerId_petId: {
          businessId,
          customerId: pet.customerId,
          petId: pet.id
        }
      },
      update: {
        lastVisitAt,
        daysInactive,
        score,
        status
      },
      create: {
        businessId,
        customerId: pet.customerId,
        petId: pet.id,
        lastVisitAt,
        daysInactive,
        score,
        status
      }
    });

    if (status !== CustomerRetentionStatus.ACTIVE) {
      const existingEvent = await prisma.petTimelineEvent.findFirst({
        where: {
          businessId,
          petId: pet.id,
          type: PetTimelineEventType.RETENTION,
          metadata: {
            path: ["retentionId"],
            equals: retention.id
          }
        },
        select: { id: true }
      });

      if (!existingEvent) {
        await createPetTimelineEvent({
          businessId,
          petId: pet.id,
          customerId: pet.customerId,
          type: PetTimelineEventType.RETENTION,
          title: "Cliente entrou em risco de retorno",
          description: `${pet.name} esta ha ${daysInactive} dias sem atendimento. Status: ${status}.`,
          eventDate: new Date(),
          metadata: { retentionId: retention.id, status, daysInactive, score }
        });
      }
    }

    results.push(retention);
  }

  return results;
}

export async function getRetentionDashboard(businessId: string, filters: RetentionFilters) {
  await recalculateCustomerRetention(businessId);

  const range = rangeWhere(filters.range);
  const appointmentFilter =
    filters.serviceId || filters.professionalId
      ? {
          some: {
            serviceId: filters.serviceId,
            professionalId: filters.professionalId
          }
        }
      : undefined;
  const where: Prisma.CustomerRetentionWhereInput = {
    businessId,
    daysInactive: range,
    pet: {
      species: filters.species ? { equals: filters.species, mode: "insensitive" } : undefined,
      appointments: appointmentFilter
    }
  };

  const [retentions, buckets, logs, services, professionals, species] = await Promise.all([
    prisma.customerRetention.findMany({
      where,
      include: {
        customer: true,
        pet: true,
        campaignLogs: { orderBy: { createdAt: "desc" }, take: 3 }
      },
      orderBy: [{ status: "desc" }, { daysInactive: "desc" }],
      take: 80
    }),
    prisma.customerRetention.findMany({
      where: { businessId },
      select: { daysInactive: true, status: true }
    }),
    prisma.returnCampaignLog.findMany({
      where: { businessId },
      orderBy: { createdAt: "desc" },
      take: 80,
      include: { customer: true, pet: true }
    }),
    prisma.service.findMany({ where: { businessId, status: { not: "ARCHIVED" } }, orderBy: { name: "asc" } }),
    prisma.professional.findMany({ where: { businessId }, orderBy: { fullName: "asc" } }),
    prisma.pet.findMany({ where: { businessId }, distinct: ["species"], select: { species: true }, orderBy: { species: "asc" } })
  ]);

  const sent = logs.filter((log) => log.status === ReturnCampaignLogStatus.SENT || log.status === ReturnCampaignLogStatus.SCHEDULED || log.status === ReturnCampaignLogStatus.RESPONDED).length;
  const scheduled = logs.filter((log) => log.status === ReturnCampaignLogStatus.SCHEDULED).length;
  const recoveredRevenue = scheduled * 18000;

  return {
    retentions,
    buckets: {
      d30: buckets.filter((item) => item.daysInactive >= 30 && item.daysInactive < 60).length,
      d60: buckets.filter((item) => item.daysInactive >= 60 && item.daysInactive < 90).length,
      d90: buckets.filter((item) => item.daysInactive >= 90 && item.daysInactive < 120).length,
      d120: buckets.filter((item) => item.daysInactive >= 120).length
    },
    metrics: {
      recoveredCustomers: scheduled,
      messagesSent: sent,
      returnRate: sent === 0 ? 0 : Math.round((scheduled / sent) * 100),
      recoveredRevenueCents: recoveredRevenue
    },
    logs,
    services,
    professionals,
    species: species.map((item) => item.species)
  };
}

async function getWhatsAppRuntimeConfig(businessId: string) {
  const business = await prisma.business.findUnique({
    where: { id: businessId },
    include: { webhookCredentials: true }
  });

  if (!business?.webhookCredentials?.phoneNumberId) {
    throw new AppError("WhatsApp nao configurado para campanha de retorno.", 400);
  }

  const accessToken = decryptSecret(business.webhookCredentials.accessToken);
  if (!accessToken) {
    throw new AppError("Token do WhatsApp indisponivel.", 400);
  }

  return {
    phoneNumberId: business.webhookCredentials.phoneNumberId,
    accessToken
  };
}

export async function queueReturnCampaignForRetention(businessId: string, retentionId: string, createdBy?: string) {
  const retention = await prisma.customerRetention.findFirst({
    where: { id: retentionId, businessId },
    include: { customer: true, pet: true }
  });

  if (!retention) {
    throw new AppError("Registro de retenção não encontrado.", 404);
  }

  const message = renderReturnMessage({ nome: retention.customer.fullName, pet: retention.pet.name });
  const log = await prisma.returnCampaignLog.create({
    data: {
      businessId,
      customerId: retention.customerId,
      petId: retention.petId,
      retentionId: retention.id,
      status: ReturnCampaignLogStatus.QUEUED,
      message,
      createdBy
    }
  });

  const job = await enqueueReturnCampaign({ logId: log.id });
  if (!job) {
    await prisma.returnCampaignLog.update({
      where: { id: log.id },
      data: {
        status: ReturnCampaignLogStatus.FAILED,
        errorMessage: "Redis indisponivel para enfileirar campanha de retorno."
      }
    });
    throw new AppError("Recursos automáticos indisponíveis. Configure Redis para campanhas de retorno.", 503);
  }

  return log;
}

export async function processReturnCampaignJob(input: { logId: string }) {
  const log = await prisma.returnCampaignLog.findUnique({
    where: { id: input.logId },
    include: { business: true, customer: true, pet: true }
  });

  if (!log || log.status !== ReturnCampaignLogStatus.QUEUED) {
    return;
  }

  try {
    const config = await getWhatsAppRuntimeConfig(log.businessId);
    const result = await sendWhatsAppMessageWithConfig({
      phoneNumberId: config.phoneNumberId,
      accessToken: config.accessToken,
      to: log.customer.phone,
      body: log.message
    });

    await prisma.returnCampaignLog.update({
      where: { id: log.id },
      data: {
        status: ReturnCampaignLogStatus.SENT,
        sentAt: new Date(),
        externalId: result.messages?.[0]?.id ?? null,
        metadata: result
      }
    });

    await createPetTimelineEvent({
      businessId: log.businessId,
      petId: log.petId,
      customerId: log.customerId,
      type: PetTimelineEventType.WHATSAPP,
      title: "Mensagem de retorno enviada pelo WhatsApp",
      description: log.message,
      eventDate: new Date(),
      metadata: {
        returnCampaignLogId: log.id,
        externalId: result.messages?.[0]?.id ?? null
      }
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Falha ao enviar campanha de retorno.";
    await prisma.returnCampaignLog.update({
      where: { id: log.id },
      data: {
        status: ReturnCampaignLogStatus.FAILED,
        errorMessage: message
      }
    });
    throw error;
  }
}

export async function markReturnCampaignScheduled(businessId: string, retentionId: string) {
  const latest = await prisma.returnCampaignLog.findFirst({
    where: { businessId, retentionId },
    orderBy: { createdAt: "desc" }
  });

  if (latest) {
    await prisma.returnCampaignLog.update({
      where: { id: latest.id },
      data: {
        status: ReturnCampaignLogStatus.SCHEDULED,
        scheduledAt: new Date()
      }
    });
  }
}
