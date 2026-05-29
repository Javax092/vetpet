import { z } from "zod";

import { emailSchema, normalizeText, optionalString, phoneSchema } from "@/server/validation/common";

export const customerSchema = z.object({
  fullName: z.string().trim().min(2).max(120).transform(normalizeText),
  phone: phoneSchema,
  email: emailSchema,
  notes: optionalString,
  address: optionalString,
  city: optionalString,
  state: optionalString
});
