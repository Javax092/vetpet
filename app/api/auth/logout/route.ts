import { NextResponse } from "next/server";

import { logout } from "@/server/auth/session";
import { apiErrorResponse } from "@/server/http";

export async function POST() {
  try {
    await logout();
    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
