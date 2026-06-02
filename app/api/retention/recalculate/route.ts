import { NextResponse } from "next/server";

import { recalculateCustomerRetention } from "@/server/data/retention";
import { apiErrorResponse, requireApiRole } from "@/server/http";

export async function POST() {
  try {
    const session = await requireApiRole(["ADMIN", "ATTENDANT"]);
    const result = await recalculateCustomerRetention(session.business.id);
    return NextResponse.json({ ok: true, count: result.length });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
