import { z } from "zod";

const tokenizedTemplateSchema = z
  .string()
  .trim()
  .min(12, "Escreva um template mais completo para o lembrete.")
  .max(1000, "O template precisa ter no maximo 1000 caracteres.");

export const reminderSettingsSchema = z.object({
  automationEnabled: z.boolean().default(false),
  reminder24hEnabled: z.boolean().default(true),
  reminder2hEnabled: z.boolean().default(true),
  template24h: tokenizedTemplateSchema,
  template2h: tokenizedTemplateSchema,
  minimumSendTime: z
    .string()
    .trim()
    .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Informe um horario minimo valido no formato HH:MM.")
});

export type ReminderSettingsInput = z.infer<typeof reminderSettingsSchema>;
