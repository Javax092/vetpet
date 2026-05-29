import { ServiceStatus } from "@prisma/client";

import { prisma } from "@/lib/prisma";

export async function getBusinessOptions(businessId: string) {
  const [customers, pets, professionals, services] = await Promise.all([
    prisma.customer.findMany({ where: { businessId, isActive: true }, orderBy: { fullName: "asc" } }),
    prisma.pet.findMany({ where: { businessId }, orderBy: { name: "asc" } }),
    prisma.professional.findMany({ where: { businessId }, orderBy: { fullName: "asc" } }),
    prisma.service.findMany({ where: { businessId, status: ServiceStatus.ACTIVE }, orderBy: { name: "asc" } })
  ]);

  return { customers, pets, professionals, services };
}
