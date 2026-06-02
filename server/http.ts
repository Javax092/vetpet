import { ZodError } from "zod";
import { NextResponse } from "next/server";

import { getSession } from "@/server/auth/session";
import { AppError, getErrorMessage } from "@/server/errors";
import type { UserRole } from "@prisma/client";

export async function requireApiSession() {
  const session = await getSession();
  if (!session) {
    throw new AppError("Sessao invalida ou expirada.", 401);
  }
  if (!session.business) {
    throw new AppError("Workspace indisponivel para esta sessao.", 403);
  }
  return session;
}

export async function requireApiRole(allowedRoles: UserRole[]) {
  const session = await requireApiSession();
  if (!allowedRoles.includes(session.user.role)) {
    throw new AppError("Voce nao tem permissao para acessar este recurso.", 403);
  }
  return session;
}

export function apiErrorResponse(error: unknown) {
  if (error instanceof ZodError) {
    return NextResponse.json({ error: "validation_error", message: error.issues[0]?.message ?? "Entrada invalida." }, { status: 422 });
  }
  if (error instanceof AppError) {
    return NextResponse.json({ error: "app_error", message: error.message }, { status: error.statusCode });
  }
  return NextResponse.json({ error: "internal_error", message: getErrorMessage(error) }, { status: 500 });
}
