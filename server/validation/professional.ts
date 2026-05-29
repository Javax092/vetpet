import { ProfessionalStatus, UserRole } from "@prisma/client";
import { z } from "zod";

import { optionalString } from "@/server/validation/common";

export const professionalSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  role: z.nativeEnum(UserRole),
  specialty: optionalString,
  avatarUrl: optionalString,
  status: z.nativeEnum(ProfessionalStatus).default(ProfessionalStatus.ACTIVE),
  schedule: optionalString,
  availability: optionalString
});
