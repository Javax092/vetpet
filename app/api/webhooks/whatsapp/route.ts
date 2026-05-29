import { NextRequest, NextResponse } from "next/server";

import { getWhatsAppConfigBySlug, recordWhatsAppLog, registerIncomingWebhook } from "@/server/data/whatsapp";
import { validateWebhookSignature } from "@/server/security/webhook";

export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const slug = url.searchParams.get("business");
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");

  if (!slug) {
    return NextResponse.json({ error: "missing_business" }, { status: 400 });
  }

  const business = await getWhatsAppConfigBySlug(slug);

  if (mode === "subscribe" && token === business.webhookCredentials?.verifyToken) {
    await recordWhatsAppLog(business.id, "webhook_verification_succeeded", { mode }, 200);
    return new NextResponse(challenge ?? "ok");
  }

  await recordWhatsAppLog(business.id, "webhook_verification_failed", { mode, tokenReceived: Boolean(token) }, 403);

  return NextResponse.json({ error: "forbidden" }, { status: 403 });
}

export async function POST(request: NextRequest) {
  const slug = request.nextUrl.searchParams.get("business");
  if (!slug) {
    return NextResponse.json({ error: "missing_business" }, { status: 400 });
  }

  const raw = await request.text();
  const signature = request.headers.get("x-hub-signature-256");
  const business = await getWhatsAppConfigBySlug(slug);
  const appSecret = business.webhookCredentials?.appSecret;
  if (appSecret) {
    const valid = validateWebhookSignature(raw, signature, appSecret);
    if (!valid && process.env.NODE_ENV === "production") {
      await recordWhatsAppLog(business.id, "webhook_signature_failed", { signaturePresent: Boolean(signature) }, 401);
      return NextResponse.json({ error: "invalid_signature" }, { status: 401 });
    }
  }

  const payload = JSON.parse(raw) as Record<string, unknown>;
  await registerIncomingWebhook(slug, payload);

  return NextResponse.json({ ok: true });
}
