import { NextResponse, type NextRequest } from "next/server";

import { verifySessionJwt } from "@/server/auth/token";

const publicRoutes = ["/login", "/cadastro", "/recuperar-senha"];
const publicApiRoutes = ["/api/auth/login", "/api/auth/register", "/api/auth/logout", "/api/webhooks/whatsapp"];
const onboardingRoute = "/create-workspace";
const SESSION_COOKIE = "vetflow_session";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (publicApiRoutes.some((route) => pathname.startsWith(route))) {
    return NextResponse.next();
  }

  if (pathname === "/admin") {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  const rawCookie = request.cookies.get(SESSION_COOKIE)?.value;
  const sessionToken = rawCookie?.split(".").slice(1).join(".") ?? null;

  let hasSession = false;
  let hasBusiness = false;
  let role: string | null = null;
  if (sessionToken) {
    try {
      const payload = await verifySessionJwt(sessionToken);
      hasSession = true;
      hasBusiness = typeof payload.bid === "string" && payload.bid.length > 0;
      role = typeof payload.role === "string" ? payload.role : null;
    } catch {
      hasSession = false;
      hasBusiness = false;
    }
  }

  if (publicRoutes.some((route) => pathname.startsWith(route))) {
    if (hasSession) {
      return NextResponse.redirect(new URL(hasBusiness ? (role === "PROFESSIONAL" ? "/agenda" : "/dashboard") : onboardingRoute, request.url));
    }
    return NextResponse.next();
  }

  if (pathname.startsWith(onboardingRoute)) {
    if (!hasSession) {
      return NextResponse.redirect(new URL("/login", request.url));
    }

    if (hasBusiness) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }

    return NextResponse.next();
  }

  if (!hasSession) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (!hasBusiness) {
    return NextResponse.redirect(new URL(onboardingRoute, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"]
};
