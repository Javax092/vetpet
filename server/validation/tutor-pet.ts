import { z } from "zod";

import { AppointmentStatus } from "@prisma/client";

import { customerSchema } from "@/server/validation/customer";
import { optionalString } from "@/server/validation/common";
import { petSchema } from "@/server/validation/pet";

const optionalAppointmentSchema = z.object({
  serviceId: z.string().trim().optional().transform((value) => value || undefined),
  professionalId: z.string().trim().optional().transform((value) => value || undefined),
  date: optionalString,
  time: optionalString,
  notes: optionalString,
  status: z.nativeEnum(AppointmentStatus).default(AppointmentStatus.CONFIRMED)
});

export const tutorPetSchema = z.object({
  customer: customerSchema,
  pet: petSchema.omit({ customerId: true, photoUrl: true }),
  appointment: optionalAppointmentSchema,
  nextStep: z.enum(["save", "schedule", "open_agenda"]).default("save"),
  redirectDate: optionalString,
  redirectTime: optionalString
}).superRefine((input, ctx) => {
  if (input.nextStep === "schedule") {
    if (!input.appointment.serviceId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["appointment", "serviceId"],
        message: "Selecione um servico para continuar."
      });
    }

    if (!input.appointment.date) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["appointment", "date"],
        message: "Informe a data do atendimento."
      });
    }

    if (!input.appointment.time) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["appointment", "time"],
        message: "Informe o horario do atendimento."
      });
    }
  }
});

export const tutorPetRedirectStatus = {
  schedule: AppointmentStatus.CONFIRMED,
  open_agenda: AppointmentStatus.CONFIRMED
} as const;
