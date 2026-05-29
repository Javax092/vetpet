import { env } from "@/lib/env";

async function parseResponse(response: Response) {
  const data = await response.json();

  if (!response.ok) {
    const message =
      typeof data?.error?.message === "string"
        ? data.error.message
        : "A Meta rejeitou a requisicao.";
    throw new Error(message);
  }

  return data;
}

export async function sendWhatsAppMessageWithConfig({
  phoneNumberId,
  accessToken,
  to,
  body
}: {
  phoneNumberId: string;
  accessToken: string;
  to: string;
  body: string;
}) {
  const response = await fetch(`https://graph.facebook.com/v22.0/${phoneNumberId}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "text",
      text: { body }
    })
  });

  return parseResponse(response);
}

export async function testWhatsAppConnection({
  phoneNumberId,
  accessToken
}: {
  phoneNumberId: string;
  accessToken: string;
}) {
  const response = await fetch(`https://graph.facebook.com/v22.0/${phoneNumberId}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`
    }
  });

  return parseResponse(response);
}

export async function sendWhatsAppMessage({
  to,
  body
}: {
  to: string;
  body: string;
}) {
  if (!env.WHATSAPP_ACCESS_TOKEN || !env.WHATSAPP_PHONE_NUMBER_ID) {
    return { mode: "mock", to, body };
  }

  return sendWhatsAppMessageWithConfig({
    phoneNumberId: env.WHATSAPP_PHONE_NUMBER_ID,
    accessToken: env.WHATSAPP_ACCESS_TOKEN,
    to,
    body
  });
}
