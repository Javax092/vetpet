import {
  AppointmentStatus,
  Prisma,
  ProfessionalStatus,
  ServiceStatus,
  type UserRole
} from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { scheduleAppointmentReminders, syncAppointmentReminderState } from "@/server/data/reminders";
import { createTimelineEventFromAppointment } from "@/server/data/pet-timeline";
import { AppError } from "@/server/errors";
import { assertAppointmentWindow } from "@/server/domain/schedule";
import { appointmentSchema } from "@/server/validation/appointment";
import { customerSchema } from "@/server/validation/customer";
import { petSchema } from "@/server/validation/pet";
import { professionalSchema } from "@/server/validation/professional";
import { serviceSchema } from "@/server/validation/service";
import { tutorPetSchema } from "@/server/validation/tutor-pet";

async function assertBusinessOwnership(model: "customer" | "pet" | "professional" | "service" | "appointment", id: string, businessId: string) {
  const record =
    model === "customer"
      ? await prisma.customer.findFirst({ where: { id, businessId }, select: { id: true } })
      : model === "pet"
        ? await prisma.pet.findFirst({ where: { id, businessId }, select: { id: true } })
        : model === "professional"
          ? await prisma.professional.findFirst({ where: { id, businessId }, select: { id: true } })
          : model === "service"
            ? await prisma.service.findFirst({ where: { id, businessId }, select: { id: true } })
            : await prisma.appointment.findFirst({ where: { id, businessId }, select: { id: true } });

  if (!record) {
    throw new AppError("Registro nao encontrado.", 404);
  }
}

export async function listCustomers(businessId: string) {
  const now = new Date();

  return prisma.customer.findMany({
    where: { businessId },
    include: {
      _count: { select: { pets: true } },
      pets: {
        select: {
          id: true,
          name: true,
          species: true
        },
        orderBy: { name: "asc" }
      },
      appointments: {
        where: {
          OR: [{ startsAt: { gte: now } }, { startsAt: { lt: now } }]
        },
        orderBy: { startsAt: "desc" },
        take: 3,
        include: {
          pet: true,
          service: true
        }
      }
    },
    orderBy: [{ isActive: "desc" }, { fullName: "asc" }]
  });
}

export async function saveCustomer(businessId: string, input: unknown, customerId?: string) {
  const parsed = customerSchema.parse(input);
  if (customerId) {
    await assertBusinessOwnership("customer", customerId, businessId);
  }

  return prisma.customer.upsert({
    where: { id: customerId ?? "create-customer-placeholder" },
    update: parsed,
    create: { businessId, ...parsed }
  });
}

export async function deactivateCustomer(businessId: string, customerId: string) {
  await assertBusinessOwnership("customer", customerId, businessId);
  return prisma.customer.update({
    where: { id: customerId },
    data: { isActive: false }
  });
}

export async function listPets(businessId: string) {
  const now = new Date();

  return prisma.pet.findMany({
    where: { businessId },
    include: {
      customer: true,
      appointments: {
        where: {
          OR: [{ startsAt: { gte: now } }, { startsAt: { lt: now } }]
        },
        include: {
          service: true,
          professional: true,
          customer: true
        },
        orderBy: { startsAt: "desc" },
        take: 3
      }
    },
    orderBy: { name: "asc" }
  });
}

export async function savePet(businessId: string, input: unknown, petId?: string) {
  const parsed = petSchema.parse(input);
  const customer = await prisma.customer.findFirst({
    where: { id: parsed.customerId, businessId }
  });
  if (!customer) throw new AppError("Tutor nao encontrado para esta empresa.", 404);
  if (petId) await assertBusinessOwnership("pet", petId, businessId);

  return prisma.pet.upsert({
    where: { id: petId ?? "create-pet-placeholder" },
    update: {
      ...parsed,
      weightKg: parsed.weightKg,
      vaccines: parsed.vaccines ? { raw: parsed.vaccines } : Prisma.JsonNull
    },
    create: {
      businessId,
      ...parsed,
      weightKg: parsed.weightKg,
      vaccines: parsed.vaccines ? { raw: parsed.vaccines } : Prisma.JsonNull
    }
  });
}

export async function createTutorWithPetRecord(businessId: string, input: unknown) {
  const parsed = tutorPetSchema.parse(input);

  const result = await prisma.$transaction(async (tx) => {
    const customerMatches = await tx.customer.findMany({
      where: {
        businessId,
        OR: [
          { phone: parsed.customer.phone },
          ...(parsed.customer.email ? [{ email: parsed.customer.email }] : [])
        ]
      },
      orderBy: { createdAt: "asc" }
    });

    const uniqueCustomerIds = [...new Set(customerMatches.map((customer) => customer.id))];
    if (uniqueCustomerIds.length > 1) {
      throw new AppError("Ja existe mais de um tutor com este telefone ou e-mail. Revise a base antes de vincular um novo pet.", 409);
    }

    const matchedCustomer = customerMatches[0];
    const customer = matchedCustomer
      ? await tx.customer.update({
          where: { id: matchedCustomer.id },
          data: {
            fullName: parsed.customer.fullName,
            phone: parsed.customer.phone,
            email: parsed.customer.email ?? matchedCustomer.email,
            notes: parsed.customer.notes ?? matchedCustomer.notes,
            address: parsed.customer.address ?? matchedCustomer.address,
            city: parsed.customer.city ?? matchedCustomer.city,
            state: parsed.customer.state ?? matchedCustomer.state,
            isActive: true
          }
        })
      : await tx.customer.create({
          data: {
            businessId,
            ...parsed.customer,
            isActive: true
          }
        });

    const existingPet = await tx.pet.findFirst({
      where: {
        businessId,
        customerId: customer.id,
        name: {
          equals: parsed.pet.name,
          mode: "insensitive"
        },
        species: {
          equals: parsed.pet.species,
          mode: "insensitive"
        }
      }
    });

    if (existingPet) {
      throw new AppError("Este tutor ja possui um pet com o mesmo nome e especie cadastrado.", 409);
    }

    const pet = await tx.pet.create({
      data: {
        businessId,
        customerId: customer.id,
        ...parsed.pet,
        weightKg: parsed.pet.weightKg,
        vaccines: parsed.pet.vaccines ? { raw: parsed.pet.vaccines } : Prisma.JsonNull
      }
    });

    let appointment: Awaited<ReturnType<typeof tx.appointment.create>> | null = null;

    if (parsed.nextStep === "schedule") {
      const service = await tx.service.findFirst({
        where: {
          id: parsed.appointment.serviceId,
          businessId,
          status: ServiceStatus.ACTIVE
        }
      });

      if (!service) {
        throw new AppError("Servico indisponivel para agendamento.", 409);
      }

      const effectiveProfessionalId = parsed.appointment.professionalId ?? service.professionalId ?? undefined;
      const professional = effectiveProfessionalId
        ? await tx.professional.findFirst({
            where: {
              id: effectiveProfessionalId,
              businessId,
              status: ProfessionalStatus.ACTIVE
            }
          })
        : null;

      if (effectiveProfessionalId && !professional) {
        throw new AppError("Profissional indisponivel para este atendimento.", 409);
      }

      const startsAt = new Date(`${parsed.appointment.date}T${parsed.appointment.time}:00`);
      if (Number.isNaN(startsAt.getTime())) {
        throw new AppError("Data ou horario do atendimento invalidos.", 400);
      }

      const endsAt = new Date(startsAt.getTime() + service.durationMinutes * 60_000);

      await assertAppointmentWindow({
        db: tx,
        businessId,
        startsAt,
        endsAt,
        professionalId: effectiveProfessionalId
      });

      appointment = await tx.appointment.create({
        data: {
          businessId,
          customerId: customer.id,
          petId: pet.id,
          serviceId: service.id,
          professionalId: effectiveProfessionalId,
          startsAt,
          endsAt,
          status: parsed.appointment.status,
          notes: parsed.appointment.notes,
          source: "intake-flow",
          priceCents: service.priceCents
        },
        include: {
          service: true
        }
      });
    }

    return {
      customer,
      pet,
      appointment,
      nextStep: parsed.nextStep,
      redirectDate: parsed.redirectDate,
      redirectTime: parsed.redirectTime
    };
  });

  if (result.appointment) {
    await createTimelineEventFromAppointment(businessId, result.appointment.id, "created");
    await scheduleAppointmentReminders(businessId, result.appointment.id);
  }

  return result;
}

export async function deletePet(businessId: string, petId: string) {
  await assertBusinessOwnership("pet", petId, businessId);
  return prisma.pet.delete({ where: { id: petId } });
}

export async function listProfessionals(businessId: string) {
  return prisma.professional.findMany({
    where: { businessId },
    include: {
      _count: { select: { appointments: true, services: true } },
      services: {
        where: { status: { not: ServiceStatus.ARCHIVED } },
        orderBy: { name: "asc" }
      },
      appointments: {
        include: {
          service: true,
          pet: true
        },
        orderBy: { startsAt: "asc" },
        take: 3
      }
    },
    orderBy: { fullName: "asc" }
  });
}

export async function saveProfessional(businessId: string, input: unknown, professionalId?: string) {
  const parsed = professionalSchema.parse(input);
  if (professionalId) await assertBusinessOwnership("professional", professionalId, businessId);

  return prisma.professional.upsert({
    where: { id: professionalId ?? "create-prof-placeholder" },
    update: {
      ...parsed,
      schedule: parsed.schedule ? { raw: parsed.schedule } : Prisma.JsonNull,
      availability: parsed.availability ? { raw: parsed.availability } : Prisma.JsonNull
    },
    create: {
      businessId,
      ...parsed,
      schedule: parsed.schedule ? { raw: parsed.schedule } : Prisma.JsonNull,
      availability: parsed.availability ? { raw: parsed.availability } : Prisma.JsonNull
    }
  });
}

export async function disableProfessional(businessId: string, professionalId: string) {
  await assertBusinessOwnership("professional", professionalId, businessId);
  return prisma.professional.update({
    where: { id: professionalId },
    data: { status: ProfessionalStatus.OFFLINE }
  });
}

export async function listServices(businessId: string) {
  return prisma.service.findMany({
    where: {
      businessId,
      status: { not: ServiceStatus.ARCHIVED }
    },
    include: { professional: true, _count: { select: { appointments: true } } },
    orderBy: [{ status: "asc" }, { name: "asc" }]
  });
}

export async function saveService(businessId: string, input: unknown, serviceId?: string) {
  const parsed = serviceSchema.parse(input);
  if (parsed.professionalId) {
    const professional = await prisma.professional.findFirst({
      where: { id: parsed.professionalId, businessId }
    });
    if (!professional) throw new AppError("Profissional nao encontrado para esta empresa.", 404);
  }
  if (serviceId) await assertBusinessOwnership("service", serviceId, businessId);

  return prisma.service.upsert({
    where: { id: serviceId ?? "create-service-placeholder" },
    update: parsed,
    create: { businessId, ...parsed }
  });
}

export async function archiveService(businessId: string, serviceId: string) {
  await assertBusinessOwnership("service", serviceId, businessId);
  return prisma.service.update({
    where: { id: serviceId },
    data: { status: ServiceStatus.ARCHIVED }
  });
}

export async function setServiceStatus(businessId: string, serviceId: string, status: ServiceStatus) {
  await assertBusinessOwnership("service", serviceId, businessId);

  return prisma.service.update({
    where: { id: serviceId },
    data: { status }
  });
}

export async function listAppointments(
  businessId: string,
  filters: { date?: string; professionalId?: string; status?: AppointmentStatus }
) {
  const day = filters.date ? new Date(`${filters.date}T00:00:00`) : new Date();
  day.setHours(0, 0, 0, 0);
  const nextDay = new Date(day);
  nextDay.setDate(day.getDate() + 1);

  return prisma.appointment.findMany({
    where: {
      businessId,
      startsAt: { gte: day, lt: nextDay },
      professionalId: filters.professionalId,
      status: filters.status
    },
    include: {
      customer: true,
      pet: true,
      professional: true,
      service: true
    },
    orderBy: { startsAt: "asc" }
  });
}

export async function saveAppointment(businessId: string, input: unknown, appointmentId?: string) {
  const parsed = appointmentSchema.parse(input);
  const [customer, pet, service, professional] = await Promise.all([
    prisma.customer.findFirst({ where: { id: parsed.customerId, businessId } }),
    prisma.pet.findFirst({ where: { id: parsed.petId, businessId } }),
    prisma.service.findFirst({ where: { id: parsed.serviceId, businessId, status: ServiceStatus.ACTIVE } }),
    parsed.professionalId ? prisma.professional.findFirst({ where: { id: parsed.professionalId, businessId, status: ProfessionalStatus.ACTIVE } }) : Promise.resolve(null)
  ]);

  if (!customer || !pet || !service) {
    throw new AppError("Relacionamentos do agendamento invalidos.", 404);
  }
  if (pet.customerId !== customer.id) {
    throw new AppError("Este pet nao pertence ao tutor selecionado.", 409);
  }
  if (parsed.professionalId && !professional) {
    throw new AppError("Profissional nao encontrado para esta empresa.", 404);
  }

  const startsAt = new Date(parsed.startsAt);
  const endsAt = new Date(startsAt.getTime() + service.durationMinutes * 60_000);
  const effectiveProfessionalId = parsed.professionalId ?? service.professionalId ?? undefined;
  await assertAppointmentWindow({
    businessId,
    startsAt,
    endsAt,
    professionalId: effectiveProfessionalId,
    ignoreAppointmentId: appointmentId
  });

  if (appointmentId) await assertBusinessOwnership("appointment", appointmentId, businessId);

  const appointment = await prisma.appointment.upsert({
    where: { id: appointmentId ?? "create-appointment-placeholder" },
    update: {
      ...parsed,
      professionalId: effectiveProfessionalId,
      startsAt,
      endsAt,
      priceCents: service.priceCents
    },
    create: {
      businessId,
      ...parsed,
      professionalId: effectiveProfessionalId,
      startsAt,
      endsAt,
      priceCents: service.priceCents
    }
  });

  await scheduleAppointmentReminders(businessId, appointment.id);
  await createTimelineEventFromAppointment(businessId, appointment.id, appointmentId ? "updated" : "created");
  return appointment;
}

export async function setAppointmentStatus(businessId: string, appointmentId: string, status: AppointmentStatus) {
  await assertBusinessOwnership("appointment", appointmentId, businessId);
  const appointment = await prisma.appointment.update({
    where: { id: appointmentId },
    data: { status }
  });
  await syncAppointmentReminderState(businessId, appointmentId, status);
  await createTimelineEventFromAppointment(
    businessId,
    appointmentId,
    status === AppointmentStatus.COMPLETED ? "completed" : "updated"
  );
  return appointment;
}

export async function getRoleCounts(businessId: string) {
  const counts = await prisma.user.groupBy({
    by: ["role"],
    where: { businessId, isActive: true },
    _count: { _all: true }
  });

  return counts.reduce<Record<UserRole, number>>((acc, item) => {
    acc[item.role] = item._count._all;
    return acc;
  }, {
    ADMIN: 0,
    ATTENDANT: 0,
    PROFESSIONAL: 0
  });
}
