import { z } from "zod";

import { optionalString, phoneSchema } from "@/server/validation/common";

export const whatsappConfigSchema = z.object({
  clinicPhone: phoneSchema,
  phoneNumberId: z.string().trim().min(5, "Informe o Phone Number ID do WhatsApp."),
  accessToken: z.string().trim().optional(),
  verifyToken: z.string().trim().min(8, "Defina um Verify Token com pelo menos 8 caracteres."),
  appSecret: optionalString
});

export const whatsappConnectionTestSchema = z.object({
  businessId: z.string().trim().min(1)
});

export const whatsappTestMessageSchema = z.object({
  businessId: z.string().trim().min(1),
  to: phoneSchema,
  body: z.string().trim().min(3, "Escreva uma mensagem de teste.")
});
