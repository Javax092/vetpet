import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { sendWhatsAppTestMessage } from "@/server/data/whatsapp";
import { apiErrorResponse, requireApiRole } from "@/server/http";

const schema = z.object({
  to: z.string().min(8),
  body: z.string().min(1)
});

export async function POST(request: NextRequest) {
  try {
    const session = await requireApiRole(["ADMIN"]);
    const input = schema.parse(await request.json());
    const result = await sendWhatsAppTestMessage(session.business.id, input);
    return NextResponse.json({ ok: true, result });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
