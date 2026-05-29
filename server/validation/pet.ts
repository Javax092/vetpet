import { z } from "zod";

import { cuidSchema, optionalString } from "@/server/validation/common";

export const petSchema = z.object({
  customerId: cuidSchema,
  name: z.string().trim().min(1).max(80),
  species: z.string().trim().min(2).max(80),
  breed: optionalString,
  ageYears: z.coerce.number().int().min(0).max(40).optional(),
  weightKg: z.coerce.number().min(0).max(200).optional(),
  sex: optionalString,
  medicalNotes: optionalString,
  allergies: optionalString,
  vaccines: optionalString,
  photoUrl: optionalString
});
