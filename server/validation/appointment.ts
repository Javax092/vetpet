import { AppointmentStatus } from "@prisma/client";
import { z } from "zod";

import { cuidSchema, optionalString } from "@/server/validation/common";

export const appointmentSchema = z.object({
  customerId: cuidSchema,
  petId: cuidSchema,
  professionalId: cuidSchema.optional().or(z.literal("").transform(() => undefined)),
  serviceId: cuidSchema,
  startsAt: z.string().datetime(),
  status: z.nativeEnum(AppointmentStatus).default(AppointmentStatus.CONFIRMED),
  notes: optionalString,
  source: z.string().trim().min(2).max(60).default("dashboard")
});

export const appointmentFiltersSchema = z.object({
  date: z.string().optional(),
  professionalId: z.string().trim().min(1).optional(),
  status: z.nativeEnum(AppointmentStatus).optional()
});
