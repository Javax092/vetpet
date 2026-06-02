import { AppointmentStatus, Prisma, ProfessionalStatus, ServiceStatus, UserRole } from "@prisma/client";
import { randomUUID } from "crypto";

import { prisma } from "@/lib/prisma";
import { saveProfessional, saveService } from "@/server/data/crud";
import { createTimelineEventFromAppointment } from "@/server/data/pet-timeline";
import { AppError } from "@/server/errors";
import { runWhatsAppConnectionTest, saveWhatsAppConfig } from "@/server/data/whatsapp";

export const onboardingSteps = [
  { id: 1, key: "clinicCompleted", label: "Clínica" },
  { id: 2, key: "professionalsCompleted", label: "Profissionais" },
  { id: 3, key: "servicesCompleted", label: "Serviços" },
  { id: 4, key: "whatsappCompleted", label: "WhatsApp" },
  { id: 5, key: "firstAppointmentCompleted", label: "Primeiro agendamento" },
  { id: 6, key: "completed", label: "Concluído" }
] as const;

export async function getOrCreateOnboardingProgress(businessId: string) {
  const progress = await prisma.onboardingProgress.findUnique({
    where: { businessId }
  });

  if (progress) {
    return progress;
  }

  return prisma.onboardingProgress.create({
    data: { businessId }
  });
}

export async function getOnboardingWorkspace(businessId: string, requestedStep?: number) {
  console.time("onboarding:workspace:progress");
  const progress = await getOrCreateOnboardingProgress(businessId);
  console.timeEnd("onboarding:workspace:progress");

  const step = requestedStep ?? progress.currentStep;
  const needsBusiness = step === 1 || step === 4;
  const needsProfessionals = step === 2 || step === 5;
  const needsServices = step === 3 || step === 5;

  console.time("onboarding:workspace:stepQueries");
  const [business, professionals, services] = await Promise.all([
    needsBusiness
      ? prisma.business.findUnique({
          where: { id: businessId },
          select: {
            id: true,
            name: true,
            whatsappPhone: true,
            address: true,
            logoUrl: true,
            webhookCredentials: {
              select: {
                phoneNumberId: true,
                verifyToken: true,
                appSecret: true
              }
            }
          }
        })
      : Promise.resolve(null),
    needsProfessionals
      ? prisma.professional.findMany({
          where: { businessId, status: ProfessionalStatus.ACTIVE },
          select: { id: true, fullName: true },
          orderBy: { createdAt: "asc" }
        })
      : Promise.resolve([]),
    needsServices
      ? prisma.service.findMany({
          where: { businessId, status: { not: ServiceStatus.ARCHIVED } },
          select: { id: true, name: true, category: true, durationMinutes: true },
          orderBy: { createdAt: "asc" }
        })
      : Promise.resolve([])
  ]);
  console.timeEnd("onboarding:workspace:stepQueries");

  return { progress, business, professionals, services, customers: [], pets: [] };
}

function nextStepAfter(progress: Awaited<ReturnType<typeof getOrCreateOnboardingProgress>>) {
  if (!progress.clinicCompleted) return 1;
  if (!progress.professionalsCompleted) return 2;
  if (!progress.servicesCompleted) return 3;
  if (!progress.whatsappCompleted) return 4;
  if (!progress.firstAppointmentCompleted) return 5;
  return 6;
}

export async function markOnboardingProgress(
  businessId: string,
  data: Partial<{
    clinicCompleted: boolean;
    professionalsCompleted: boolean;
    servicesCompleted: boolean;
    whatsappCompleted: boolean;
    firstAppointmentCompleted: boolean;
    completed: boolean;
  }>
) {
  const current = await getOrCreateOnboardingProgress(businessId);
  const merged = { ...current, ...data };
  const currentStep = data.completed ? 6 : nextStepAfter(merged);

  return prisma.onboardingProgress.update({
    where: { businessId },
    data: {
      ...data,
      currentStep,
      completedAt: data.completed ? new Date() : undefined
    }
  });
}

export async function saveOnboardingClinic(
  businessId: string,
  input: {
    name: string;
    phone?: string;
    whatsappPhone?: string;
    address?: string;
    logoUrl?: string;
  }
) {
  await prisma.business.update({
    where: { id: businessId },
    data: {
      name: input.name,
      whatsappPhone: input.whatsappPhone || input.phone || null,
      address: input.address || null,
      logoUrl: input.logoUrl || null
    }
  });

  return markOnboardingProgress(businessId, { clinicCompleted: true });
}

export async function saveOnboardingProfessional(
  businessId: string,
  input: {
    fullName: string;
    role: UserRole;
    specialty?: string;
    schedule?: string;
    availability?: string;
  }
) {
  await saveProfessional(businessId, {
    fullName: input.fullName,
    role: input.role,
    specialty: input.specialty,
    schedule: input.schedule,
    availability: input.availability,
    status: "ACTIVE"
  });

  return markOnboardingProgress(businessId, { professionalsCompleted: true });
}

const defaultServices = [
  { name: "Consulta", category: "Clínica", durationMinutes: 40, priceCents: "180,00" },
  { name: "Vacinação", category: "Preventivo", durationMinutes: 20, priceCents: "95,00" },
  { name: "Banho", category: "Estética", durationMinutes: 60, priceCents: "80,00" },
  { name: "Tosa", category: "Estética", durationMinutes: 75, priceCents: "110,00" },
  { name: "Exames", category: "Diagnóstico", durationMinutes: 30, priceCents: "150,00" }
] as const;

function parseBusinessHour(reference: Date, hourValue: string) {
  const [hour, minute] = hourValue.split(":").map(Number);
  const value = new Date(reference);
  value.setHours(hour, minute, 0, 0);
  return value;
}

export async function saveOnboardingServices(
  businessId: string,
  input: {
    selectedDefaults: string[];
    customName?: string;
    customCategory?: string;
    customDurationMinutes?: string;
    customPrice?: string;
  }
) {
  for (const service of defaultServices.filter((item) => input.selectedDefaults.includes(item.name))) {
    const existing = await prisma.service.findFirst({
      where: {
        businessId,
        name: {
          equals: service.name,
          mode: "insensitive"
        },
        status: { not: ServiceStatus.ARCHIVED }
      },
      select: { id: true }
    });

    if (!existing) {
      await saveService(businessId, {
        ...service,
        status: ServiceStatus.ACTIVE
      });
    }
  }

  if (input.customName?.trim()) {
    await saveService(businessId, {
      name: input.customName,
      category: input.customCategory || "Personalizado",
      durationMinutes: input.customDurationMinutes || "40",
      priceCents: input.customPrice || "0",
      status: ServiceStatus.ACTIVE
    });
  }

  return markOnboardingProgress(businessId, { servicesCompleted: true });
}

export async function saveAndTestOnboardingWhatsApp(
  businessId: string,
  input: {
    clinicPhone: string;
    phoneNumberId: string;
    accessToken: string;
    verifyToken: string;
    appSecret?: string;
  }
) {
  await saveWhatsAppConfig(businessId, input);
  const result = await runWhatsAppConnectionTest(businessId);
  await markOnboardingProgress(businessId, { whatsappCompleted: true });
  return result;
}

export async function skipOnboardingWhatsApp(businessId: string) {
  console.time("onboarding:skipWhatsApp:progress");
  let progress;
  try {
    progress = await prisma.onboardingProgress.update({
      where: { businessId },
      data: {
        whatsappCompleted: true,
        currentStep: 5
      }
    });
  } catch (error) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2025") {
      throw error;
    }

    progress = await prisma.onboardingProgress.create({
      data: {
        businessId,
        whatsappCompleted: true,
        currentStep: 5
      }
    });
  }
  console.timeEnd("onboarding:skipWhatsApp:progress");
  return progress;
}

export async function saveOnboardingFirstAppointment(
  businessId: string,
  input: {
    customerName: string;
    customerPhone: string;
    petName: string;
    species: string;
    serviceId: string;
    professionalId?: string;
    date: string;
    time: string;
  }
) {
  console.time("onboarding:firstAppointment:relations");
  const [service] = await prisma.$queryRaw<Array<{
    id: string;
    professionalId: string | null;
    durationMinutes: number;
    priceCents: number;
    opensAt: string;
    closesAt: string;
    requestedProfessionalId: string | null;
  }>>`
    SELECT
      s."id",
      s."professionalId",
      s."durationMinutes",
      s."priceCents",
      b."opensAt",
      b."closesAt",
      p."id" AS "requestedProfessionalId"
    FROM "Service" s
    INNER JOIN "Business" b ON b."id" = s."businessId"
    LEFT JOIN "Professional" p
      ON p."id" = ${input.professionalId || null}
      AND p."businessId" = ${businessId}
      AND p."status" = ${ProfessionalStatus.ACTIVE}::"ProfessionalStatus"
    WHERE s."id" = ${input.serviceId}
      AND s."businessId" = ${businessId}
      AND s."status" = ${ServiceStatus.ACTIVE}::"ServiceStatus"
    LIMIT 1
  `;
  console.timeEnd("onboarding:firstAppointment:relations");

  if (!service) {
    throw new AppError("Servico indisponivel para agendamento.", 409);
  }
  if (input.professionalId && !service.requestedProfessionalId) {
    throw new AppError("Profissional indisponivel para este atendimento.", 409);
  }

  const startsAt = new Date(`${input.date}T${input.time}:00`);
  if (Number.isNaN(startsAt.getTime())) {
    throw new AppError("Data ou horario do atendimento invalidos.", 400);
  }

  const endsAt = new Date(startsAt.getTime() + service.durationMinutes * 60_000);
  const effectiveProfessionalId = input.professionalId || service.professionalId || undefined;

  console.time("onboarding:firstAppointment:availability");
  const opening = parseBusinessHour(startsAt, service.opensAt);
  const closing = parseBusinessHour(startsAt, service.closesAt);

  if (startsAt < opening || endsAt > closing) {
    throw new AppError("Horario fora da janela operacional da clinica.");
  }

  const conflict = await prisma.appointment.findFirst({
    where: {
      businessId,
      status: { notIn: [AppointmentStatus.CANCELLED, AppointmentStatus.NO_SHOW] },
      professionalId: effectiveProfessionalId,
      startsAt: { lt: endsAt },
      endsAt: { gt: startsAt }
    },
    select: { id: true }
  });

  if (conflict) {
    throw new AppError("Conflito de horario detectado para este profissional.", 409);
  }
  console.timeEnd("onboarding:firstAppointment:availability");

  console.time("onboarding:firstAppointment:createAppointment");
  const now = new Date();
  const customerId = randomUUID();
  const petId = randomUUID();
  const appointmentId = randomUUID();
  const progressId = randomUUID();
  const [result] = await prisma.$queryRaw<{ id: string }[]>`
    WITH inserted_customer AS (
      INSERT INTO "Customer" ("id", "businessId", "fullName", "phone", "isActive", "updatedAt")
      VALUES (${customerId}, ${businessId}, ${input.customerName}, ${input.customerPhone}, true, ${now})
    ),
    inserted_pet AS (
      INSERT INTO "Pet" ("id", "businessId", "customerId", "name", "species", "updatedAt")
      VALUES (${petId}, ${businessId}, ${customerId}, ${input.petName}, ${input.species}, ${now})
    ),
    inserted_appointment AS (
      INSERT INTO "Appointment" (
        "id",
        "businessId",
        "customerId",
        "petId",
        "professionalId",
        "serviceId",
        "startsAt",
        "endsAt",
        "status",
        "source",
        "priceCents",
        "updatedAt"
      )
      VALUES (
        ${appointmentId},
        ${businessId},
        ${customerId},
        ${petId},
        ${effectiveProfessionalId ?? null},
        ${service.id},
        ${startsAt},
        ${endsAt},
        ${AppointmentStatus.CONFIRMED}::"AppointmentStatus",
        'onboarding',
        ${service.priceCents},
        ${now}
      )
      RETURNING "id"
    ),
    updated_progress AS (
      INSERT INTO "OnboardingProgress" (
        "id",
        "businessId",
        "currentStep",
        "firstAppointmentCompleted",
        "updatedAt"
      )
      VALUES (${progressId}, ${businessId}, 6, true, ${now})
      ON CONFLICT ("businessId") DO UPDATE SET
        "firstAppointmentCompleted" = true,
        "currentStep" = 6,
        "updatedAt" = ${now}
    )
    SELECT "id" FROM inserted_appointment
  `;
  console.timeEnd("onboarding:firstAppointment:createAppointment");

  if (!result) {
    throw new AppError("Nao foi possivel criar o primeiro agendamento.", 500);
  }

  void createTimelineEventFromAppointment(businessId, result.id, "created").catch((error) => {
    console.error("onboarding:firstAppointment:timeline:background", error);
  });

  return result;
}

export async function completeOnboarding(businessId: string) {
  return markOnboardingProgress(businessId, { completed: true });
}

export const onboardingDefaultServices = defaultServices;
