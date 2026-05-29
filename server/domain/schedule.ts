import type { PrismaClient, Prisma } from "@prisma/client";
import { AppointmentStatus } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { AppError } from "@/server/errors";

function parseBusinessHour(reference: Date, hourValue: string) {
  const [hour, minute] = hourValue.split(":").map(Number);
  const value = new Date(reference);
  value.setHours(hour, minute, 0, 0);
  return value;
}

export async function assertAppointmentWindow(params: {
  db?: PrismaClient | Prisma.TransactionClient;
  businessId: string;
  startsAt: Date;
  endsAt: Date;
  professionalId?: string;
  ignoreAppointmentId?: string;
}) {
  const db = params.db ?? prisma;

  const business = await db.business.findUnique({
    where: { id: params.businessId },
    select: { opensAt: true, closesAt: true }
  });

  if (!business) {
    throw new AppError("Empresa nao encontrada.", 404);
  }

  const opening = parseBusinessHour(params.startsAt, business.opensAt);
  const closing = parseBusinessHour(params.startsAt, business.closesAt);

  if (params.startsAt < opening || params.endsAt > closing) {
    throw new AppError("Horario fora da janela operacional da clinica.");
  }

  const conflict = await db.appointment.findFirst({
    where: {
      businessId: params.businessId,
      id: params.ignoreAppointmentId ? { not: params.ignoreAppointmentId } : undefined,
      status: { notIn: [AppointmentStatus.CANCELLED, AppointmentStatus.NO_SHOW] },
      professionalId: params.professionalId ?? undefined,
      startsAt: { lt: params.endsAt },
      endsAt: { gt: params.startsAt }
    },
    select: { id: true }
  });

  if (conflict) {
    throw new AppError("Conflito de horario detectado para este profissional.", 409);
  }
}
