import { AppointmentStatus, PetTimelineEventType, UserRole } from "@prisma/client";
import { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { AppError } from "@/server/errors";

export const petTimelineEventTypes = [
  PetTimelineEventType.APPOINTMENT,
  PetTimelineEventType.VACCINE,
  PetTimelineEventType.BATH,
  PetTimelineEventType.GROOMING,
  PetTimelineEventType.EXAM,
  PetTimelineEventType.SURGERY,
  PetTimelineEventType.RETURN,
  PetTimelineEventType.WHATSAPP,
  PetTimelineEventType.NOTE,
  PetTimelineEventType.PHOTO,
  PetTimelineEventType.RETENTION,
  PetTimelineEventType.OTHER
] as const;

export type PetTimelineFilters = {
  type?: PetTimelineEventType;
  group?: "appointments" | "grooming" | "vaccines" | "whatsapp" | "returns" | "notes";
  query?: string;
  sort?: "asc" | "desc";
};

export type CreatePetTimelineEventInput = {
  businessId: string;
  petId: string;
  customerId?: string | null;
  appointmentId?: string | null;
  type: PetTimelineEventType;
  title: string;
  description?: string | null;
  eventDate: Date;
  createdByUserId?: string | null;
  metadata?: Prisma.InputJsonValue;
};

function normalize(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function eventMatchesQuery(event: { title: string; description?: string | null }, query?: string) {
  if (!query?.trim()) return true;
  return normalize(`${event.title} ${event.description ?? ""}`).includes(normalize(query.trim()));
}

function groupTypes(group?: PetTimelineFilters["group"]) {
  if (group === "appointments") return [PetTimelineEventType.APPOINTMENT, PetTimelineEventType.EXAM, PetTimelineEventType.SURGERY];
  if (group === "grooming") return [PetTimelineEventType.BATH, PetTimelineEventType.GROOMING];
  if (group === "vaccines") return [PetTimelineEventType.VACCINE];
  if (group === "whatsapp") return [PetTimelineEventType.WHATSAPP];
  if (group === "returns") return [PetTimelineEventType.RETURN, PetTimelineEventType.RETENTION];
  if (group === "notes") return [PetTimelineEventType.NOTE, PetTimelineEventType.PHOTO, PetTimelineEventType.OTHER];
  return null;
}

export function inferPetTimelineType(serviceName: string, category: string): PetTimelineEventType {
  const value = `${serviceName} ${category}`.toLowerCase();
  if (/vacina|vacin|v10|v8|raiva|antirrab/.test(value)) return PetTimelineEventType.VACCINE;
  if (/banho/.test(value)) return PetTimelineEventType.BATH;
  if (/tosa|groom/.test(value)) return PetTimelineEventType.GROOMING;
  if (/exame|hemograma|ultrassom|raio/.test(value)) return PetTimelineEventType.EXAM;
  if (/cirurg/.test(value)) return PetTimelineEventType.SURGERY;
  if (/retorno|revis/.test(value)) return PetTimelineEventType.RETURN;
  return PetTimelineEventType.APPOINTMENT;
}

export function formatPetTimelineType(type: PetTimelineEventType) {
  switch (type) {
    case PetTimelineEventType.APPOINTMENT:
      return "Consulta";
    case PetTimelineEventType.VACCINE:
      return "Vacina";
    case PetTimelineEventType.BATH:
      return "Banho";
    case PetTimelineEventType.GROOMING:
      return "Tosa";
    case PetTimelineEventType.EXAM:
      return "Exame";
    case PetTimelineEventType.SURGERY:
      return "Cirurgia";
    case PetTimelineEventType.RETURN:
      return "Retorno";
    case PetTimelineEventType.WHATSAPP:
      return "WhatsApp";
    case PetTimelineEventType.NOTE:
      return "Observação";
    case PetTimelineEventType.PHOTO:
      return "Foto";
    case PetTimelineEventType.RETENTION:
      return "Retenção";
    case PetTimelineEventType.OTHER:
      return "Outro";
  }
}

export function petTimelineIcon(type: PetTimelineEventType) {
  switch (type) {
    case PetTimelineEventType.VACCINE:
      return "💉";
    case PetTimelineEventType.BATH:
      return "🛁";
    case PetTimelineEventType.GROOMING:
      return "✂️";
    case PetTimelineEventType.EXAM:
      return "🧪";
    case PetTimelineEventType.SURGERY:
      return "🏥";
    case PetTimelineEventType.RETURN:
      return "🔁";
    case PetTimelineEventType.WHATSAPP:
      return "💬";
    case PetTimelineEventType.NOTE:
      return "📝";
    case PetTimelineEventType.PHOTO:
      return "📷";
    case PetTimelineEventType.RETENTION:
      return "⚠";
    case PetTimelineEventType.OTHER:
      return "•";
    case PetTimelineEventType.APPOINTMENT:
    default:
      return "🩺";
  }
}

export async function createPetTimelineEvent(input: CreatePetTimelineEventInput) {
  const pet = await prisma.pet.findFirst({
    where: { id: input.petId, businessId: input.businessId },
    select: { id: true, customerId: true }
  });

  if (!pet) {
    throw new AppError("Pet nao encontrado para registrar timeline.", 404);
  }

  return prisma.petTimelineEvent.create({
    data: {
      businessId: input.businessId,
      petId: input.petId,
      customerId: input.customerId ?? pet.customerId,
      appointmentId: input.appointmentId ?? null,
      type: input.type,
      title: input.title,
      description: input.description ?? null,
      eventDate: input.eventDate,
      createdByUserId: input.createdByUserId ?? null,
      metadata: input.metadata ?? Prisma.JsonNull
    }
  });
}

export async function createTimelineEventFromAppointment(
  businessId: string,
  appointmentId: string,
  phase: "created" | "updated" | "completed"
) {
  const appointment = await prisma.appointment.findFirst({
    where: { id: appointmentId, businessId },
    include: {
      service: true,
      professional: true,
      pet: true,
      customer: true
    }
  });

  if (!appointment) return null;

  const type = inferPetTimelineType(appointment.service.name, appointment.service.category);
  const phaseLabel = phase === "completed" ? "realizado" : phase === "updated" ? "atualizado" : "agendado";
  const existing = await prisma.petTimelineEvent.findFirst({
    where: {
      businessId,
      appointmentId: appointment.id,
      metadata: {
        path: ["phase"],
        equals: phase
      }
    },
    select: { id: true }
  });

  if (existing) {
    return prisma.petTimelineEvent.update({
      where: { id: existing.id },
      data: {
        eventDate: phase === "completed" ? new Date() : appointment.startsAt,
        title: `${appointment.service.name} ${phaseLabel}`,
        description: [
          appointment.professional?.fullName ? `Profissional: ${appointment.professional.fullName}` : null,
          appointment.notes,
          `Status: ${appointment.status}`
        ].filter(Boolean).join(" · "),
        type,
        metadata: {
          phase,
          status: appointment.status,
          serviceId: appointment.serviceId,
          source: appointment.source
        }
      }
    });
  }

  return createPetTimelineEvent({
    businessId,
    petId: appointment.petId,
    customerId: appointment.customerId,
    appointmentId: appointment.id,
    type,
    title: `${appointment.service.name} ${phaseLabel}`,
    description: [
      appointment.professional?.fullName ? `Profissional: ${appointment.professional.fullName}` : null,
      appointment.notes,
      `Status: ${appointment.status}`
    ].filter(Boolean).join(" · "),
    eventDate: phase === "completed" ? new Date() : appointment.startsAt,
    metadata: {
      phase,
      status: appointment.status,
      serviceId: appointment.serviceId,
      source: appointment.source
    }
  });
}

export async function getPetTimeline(petId: string, businessId: string, filters: PetTimelineFilters = {}) {
  const allowedTypes = groupTypes(filters.group);
  const events = await prisma.petTimelineEvent.findMany({
    where: {
      petId,
      businessId,
      type: filters.type ?? (allowedTypes ? { in: allowedTypes } : undefined)
    },
    include: {
      customer: true,
      appointment: { include: { service: true, professional: true } },
      createdByUser: { select: { fullName: true, role: true } }
    },
    orderBy: { eventDate: filters.sort ?? "desc" }
  });

  return events
    .filter((event) => eventMatchesQuery(event, filters.query))
    .map((event) => ({
      ...event,
      source: event.appointmentId ? "Agenda" : event.createdByUser ? "Manual" : event.type === PetTimelineEventType.RETENTION ? "Retenção" : "Sistema"
    }));
}

export async function getPetTimelineStats(petId: string, businessId: string) {
  const now = new Date();
  const [appointments, retention] = await Promise.all([
    prisma.appointment.findMany({
      where: { petId, businessId, status: { notIn: [AppointmentStatus.CANCELLED, AppointmentStatus.NO_SHOW] } },
      include: { service: true },
      orderBy: { startsAt: "desc" }
    }),
    prisma.customerRetention.findFirst({ where: { petId, businessId } })
  ]);

  const lastVisit = appointments.find((appointment) => appointment.startsAt <= now);
  const nextAppointment = [...appointments].reverse().find((appointment) => appointment.startsAt > now);
  const totalRevenueCents = appointments.reduce((sum, appointment) => sum + appointment.priceCents, 0);
  const daysInactive = lastVisit ? Math.floor((Date.now() - lastVisit.startsAt.getTime()) / 86_400_000) : null;

  return {
    totalAppointments: appointments.length,
    lastVisit,
    nextAppointment,
    daysInactive,
    retention,
    totalRevenueCents
  };
}

export async function getPetAlerts(petId: string, businessId: string) {
  const pet = await prisma.pet.findFirst({
    where: { id: petId, businessId },
    include: {
      customer: true,
      timelineEvents: { orderBy: { eventDate: "desc" }, take: 1 }
    }
  });
  if (!pet) throw new AppError("Pet nao encontrado neste workspace.", 404);

  const stats = await getPetTimelineStats(petId, businessId);
  const alerts = [
    stats.daysInactive !== null && stats.daysInactive > 60 ? "Pet sem atendimento há mais de 60 dias" : null,
    stats.retention && ["INACTIVE", "LOST"].includes(stats.retention.status) ? "Retorno atrasado" : null,
    !pet.customer.phone ? "Sem WhatsApp do tutor" : null,
    pet.timelineEvents.length === 0 ? "Nenhum histórico registrado" : null,
    stats.nextAppointment && stats.nextAppointment.startsAt.getTime() - Date.now() <= 7 * 86_400_000 ? "Próximo agendamento nos próximos 7 dias" : null
  ].filter(Boolean) as string[];

  return alerts;
}

export async function getPetTimelineWorkspace(
  businessId: string,
  petId: string,
  filters: PetTimelineFilters,
  user?: { role: UserRole; fullName: string }
) {
  const pet = await prisma.pet.findFirst({
    where: { id: petId, businessId },
    include: { customer: true }
  });

  if (!pet) throw new AppError("Pet nao encontrado neste workspace.", 404);

  if (user?.role === UserRole.PROFESSIONAL) {
    const allowed = await prisma.appointment.findFirst({
      where: {
        businessId,
        petId,
        professional: {
          fullName: {
            equals: user.fullName,
            mode: "insensitive"
          }
        }
      },
      select: { id: true }
    });
    if (!allowed) throw new AppError("Voce nao tem acesso ao prontuario deste pet.", 403);
  }

  const [timeline, stats, alerts] = await Promise.all([
    getPetTimeline(petId, businessId, filters),
    getPetTimelineStats(petId, businessId),
    getPetAlerts(petId, businessId)
  ]);

  return { pet, timeline, metrics: stats, alerts };
}
