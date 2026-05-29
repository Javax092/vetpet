import { ServiceStatus } from "@prisma/client";
import { z } from "zod";

import { cuidSchema, optionalString } from "@/server/validation/common";

function parsePriceToCents(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.round(value * 100);
  }

  if (typeof value !== "string") {
    return value;
  }

  const normalized = value.trim();
  if (!normalized) {
    return 0;
  }

  const withoutThousands = normalized.replace(/\./g, "").replace(",", ".");
  const parsed = Number(withoutThousands);

  if (!Number.isFinite(parsed)) {
    return Number.NaN;
  }

  return Math.round(parsed * 100);
}

export const serviceSchema = z.object({
  professionalId: cuidSchema.optional().or(z.literal("").transform(() => undefined)),
  name: z.string().trim().min(2).max(120),
  category: z.string().trim().min(2, "Informe a categoria do servico.").max(80),
  description: optionalString,
  durationMinutes: z.coerce.number().int().min(10).max(480),
  priceCents: z.preprocess(parsePriceToCents, z.number().int().min(0, "Informe um preco valido.").max(1_000_000)),
  status: z.nativeEnum(ServiceStatus).default(ServiceStatus.ACTIVE)
});
