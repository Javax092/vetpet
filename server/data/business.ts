import { ServiceStatus } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import type { UserRole } from "@prisma/client";

export async function getBusinessOptions(businessId: string) {
  const [customers, pets, professionals, services] = await Promise.all([
    prisma.customer.findMany({ where: { businessId, isActive: true }, orderBy: { fullName: "asc" } }),
    prisma.pet.findMany({ where: { businessId }, orderBy: { name: "asc" } }),
    prisma.professional.findMany({ where: { businessId }, orderBy: { fullName: "asc" } }),
    prisma.service.findMany({ where: { businessId, status: ServiceStatus.ACTIVE }, orderBy: { name: "asc" } })
  ]);

  return { customers, pets, professionals, services };
}

export async function getProfessionalScopeForUser(businessId: string, user: { fullName: string; role: UserRole }) {
  if (user.role !== "PROFESSIONAL") {
    return null;
  }

  return prisma.professional.findFirst({
    where: {
      businessId,
      fullName: {
        equals: user.fullName,
        mode: "insensitive"
      }
    },
    select: { id: true, fullName: true }
  });
}
