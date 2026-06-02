import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { queueReturnCampaignForRetention } from "@/server/data/retention";
import { apiErrorResponse, requireApiRole } from "@/server/http";

const schema = z.object({
  retentionId: z.string().trim().min(1)
});

export async function POST(request: NextRequest) {
  try {
    const session = await requireApiRole(["ADMIN", "ATTENDANT"]);
    const input = schema.parse(await request.json());
    const log = await queueReturnCampaignForRetention(session.business.id, input.retentionId, session.user.fullName);
    return NextResponse.json({ ok: true, logId: log.id });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
