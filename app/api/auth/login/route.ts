import { NextRequest, NextResponse } from "next/server";

import { login } from "@/server/auth/session";
import { apiErrorResponse } from "@/server/http";
import { rateLimit } from "@/server/security/rate-limit";
import { getRequestIp } from "@/server/security/request";
import { loginSchema } from "@/server/validation/auth";

export async function POST(request: NextRequest) {
  try {
    const ip = getRequestIp(request);
    const limiter = rateLimit(`login:${ip}`, 10, 60_000);
    if (!limiter.allowed) {
      return NextResponse.json({ error: "rate_limit" }, { status: 429 });
    }

    const body = loginSchema.parse(await request.json());
    const user = await login(body.email, body.password);
    return NextResponse.json({
      ok: true,
      user: {
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
