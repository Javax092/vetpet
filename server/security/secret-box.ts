import crypto from "node:crypto";

import { env } from "@/lib/env";
import { AppError } from "@/server/errors";

const ENCRYPTION_PREFIX = "enc:v1:";

function getEncryptionKey() {
  const raw = env.WHATSAPP_ENCRYPTION_KEY?.trim();

  if (!raw) {
    throw new AppError("Configure WHATSAPP_ENCRYPTION_KEY para salvar credenciais do WhatsApp.", 500, false);
  }

  if (raw.length < 32) {
    throw new AppError("WHATSAPP_ENCRYPTION_KEY deve ter pelo menos 32 caracteres.", 500, false);
  }

  return crypto.createHash("sha256").update(raw).digest();
}

export function isEncryptedSecret(value?: string | null) {
  return Boolean(value?.startsWith(ENCRYPTION_PREFIX));
}

export function encryptSecret(value: string) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getEncryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();

  return [
    ENCRYPTION_PREFIX.slice(0, -1),
    iv.toString("base64url"),
    tag.toString("base64url"),
    encrypted.toString("base64url")
  ].join(":");
}

export function decryptSecret(value?: string | null) {
  if (!value) return null;

  if (!isEncryptedSecret(value)) {
    return value;
  }

  const [, , ivValue, tagValue, encryptedValue] = value.split(":");
  if (!ivValue || !tagValue || !encryptedValue) {
    throw new AppError("Credencial criptografada invalida.", 500, false);
  }

  const decipher = crypto.createDecipheriv("aes-256-gcm", getEncryptionKey(), Buffer.from(ivValue, "base64url"));
  decipher.setAuthTag(Buffer.from(tagValue, "base64url"));

  return Buffer.concat([
    decipher.update(Buffer.from(encryptedValue, "base64url")),
    decipher.final()
  ]).toString("utf8");
}
