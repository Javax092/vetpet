import type { UserRole } from "@prisma/client";

import { requireUser } from "@/server/auth/session";
import { AppError } from "@/server/errors";

export async function requireRole(allowedRoles: UserRole[]) {
  const user = await requireUser();
  if (!allowedRoles.includes(user.role)) {
    throw new AppError("Voce nao tem permissao para esta acao.", 403);
  }
  return user;
}
