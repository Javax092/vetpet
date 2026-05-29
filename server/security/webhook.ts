import crypto from "node:crypto";

export function validateWebhookSignature(payload: string, signature: string | null, secret: string) {
  if (!signature) return false;

  const expected = `sha256=${crypto.createHmac("sha256", secret).update(payload).digest("hex")}`;
  if (signature.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}
