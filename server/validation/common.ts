import { z } from "zod";

export const cuidSchema = z.string().trim().min(1).max(120);
export const optionalString = z.string().trim().optional().transform((value) => value || undefined);
export const phoneSchema = z.string().trim().min(8).max(30);
export const emailSchema = z.string().trim().email().optional().or(z.literal("").transform(() => undefined));

export function normalizeText(value: string) {
  return value.trim().replace(/\s+/g, " ");
}
