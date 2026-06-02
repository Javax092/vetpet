import { AppointmentStatus, ProfessionalStatus, ServiceStatus } from "@prisma/client";

import { findAvailableSlots } from "@/server/domain/appointments";
import { AppError } from "@/server/errors";
import { prisma } from "@/lib/prisma";

function parseHour(value: string) {
  const [hour] = value.split(":").map(Number);
  return Number.isFinite(hour) ? hour : 8;
}

function dayRange(date: string) {
  const start = new Date(`${date}T00:00:00`);
  if (Number.isNaN(start.getTime())) {
    throw new AppError("Data solicitada invalida.", 422);
  }
  const end = new Date(start);
  end.setDate(start.getDate() + 1);
  return { start, end };
}

export async function getAvailableAppointmentSlots(
  businessId: string,
  input: {
    requestedDate: string;
    serviceId: string;
    professionalId?: string;
  }
) {
  const { start, end } = dayRange(input.requestedDate);
  const [business, service, professional] = await Promise.all([
    prisma.business.findUnique({
      where: { id: businessId },
      select: { opensAt: true, closesAt: true }
    }),
    prisma.service.findFirst({
      where: { id: input.serviceId, businessId, status: ServiceStatus.ACTIVE },
      select: { id: true, durationMinutes: true, professionalId: true }
    }),
    input.professionalId
      ? prisma.professional.findFirst({
          where: { id: input.professionalId, businessId, status: ProfessionalStatus.ACTIVE },
          select: { id: true }
        })
      : Promise.resolve(null)
  ]);

  if (!business) throw new AppError("Workspace indisponivel para consulta de agenda.", 404);
  if (!service) throw new AppError("Servico indisponivel para agendamento.", 404);
  if (input.professionalId && !professional) throw new AppError("Profissional indisponivel para agendamento.", 404);

  const scopedProfessionalId = professional?.id ?? service.professionalId ?? undefined;
  const existing = await prisma.appointment.findMany({
    where: {
      businessId,
      startsAt: { gte: start, lt: end },
      status: { notIn: [AppointmentStatus.CANCELLED, AppointmentStatus.NO_SHOW] },
      professionalId: scopedProfessionalId
    },
    select: { startsAt: true, endsAt: true },
    orderBy: { startsAt: "asc" }
  });

  return findAvailableSlots({
    requestedDate: input.requestedDate,
    durationMinutes: service.durationMinutes,
    openingHour: parseHour(business.opensAt),
    closingHour: parseHour(business.closesAt),
    existing
  });
}
