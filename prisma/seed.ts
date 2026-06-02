import {
  AILogType,
  AppointmentStatus,
  MessageDirection,
  MessageStatus,
  ProfessionalStatus,
  ReminderType,
  ServiceStatus,
  UserRole
} from "@prisma/client";
import { loadEnvConfig } from "@next/env";

import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/server/auth/password";

loadEnvConfig(process.cwd());

const localAdminEmail = "admin@vetpet.local";
const localAdminPassword = "VetPet123!";
const isProduction = process.env.NODE_ENV === "production";
const defaultAdminEmail = isProduction ? process.env.ADMIN_DEFAULT_EMAIL : localAdminEmail;
const defaultAdminPassword = isProduction ? process.env.ADMIN_DEFAULT_PASSWORD : localAdminPassword;

function assertSeedEnv() {
  if (isProduction && (!defaultAdminEmail || !defaultAdminPassword)) {
    throw new Error("ADMIN_DEFAULT_EMAIL e ADMIN_DEFAULT_PASSWORD sao obrigatorios em producao.");
  }
}

async function main() {
  assertSeedEnv();
  if (!defaultAdminEmail || !defaultAdminPassword) {
    throw new Error("Credenciais de seed indisponiveis.");
  }

  const passwordHash = await hashPassword(defaultAdminPassword);
  const now = new Date();
  const todayAt = (hour: number, minute: number) => {
    const date = new Date(now);
    date.setHours(hour, minute, 0, 0);
    return date;
  };

  const business = await prisma.business.upsert({
    where: { slug: "vetpet-clinic" },
    update: {
      name: "VetPet Clinic",
      whatsappPhone: "+55 92 99999-0000"
    },
    create: {
      name: "VetPet Clinic",
      slug: "vetpet-clinic",
      whatsappPhone: "+55 92 99999-0000",
      timezone: "America/Manaus"
    }
  });

  await prisma.onboardingProgress.upsert({
    where: { businessId: business.id },
    update: {
      currentStep: 6,
      clinicCompleted: true,
      professionalsCompleted: true,
      servicesCompleted: true,
      whatsappCompleted: true,
      firstAppointmentCompleted: true,
      completed: true,
      completedAt: now
    },
    create: {
      businessId: business.id,
      currentStep: 6,
      clinicCompleted: true,
      professionalsCompleted: true,
      servicesCompleted: true,
      whatsappCompleted: true,
      firstAppointmentCompleted: true,
      completed: true,
      completedAt: now
    }
  });

  const admin = await prisma.user.upsert({
    where: { email: defaultAdminEmail.toLowerCase() },
    update: {
      businessId: business.id,
      fullName: "VetPet Admin",
      passwordHash,
      role: UserRole.ADMIN,
      isActive: true
    },
    create: {
      businessId: business.id,
      fullName: "VetPet Admin",
      email: defaultAdminEmail.toLowerCase(),
      passwordHash,
      role: UserRole.ADMIN
    }
  });

  await prisma.user.upsert({
    where: { email: "atendimento@vetpet.local" },
    update: {
      businessId: business.id,
      fullName: "Julia Atendimento",
      passwordHash,
      role: UserRole.ATTENDANT
    },
    create: {
      businessId: business.id,
      fullName: "Julia Atendimento",
      email: "atendimento@vetpet.local",
      passwordHash,
      role: UserRole.ATTENDANT
    }
  });

  const professionals = await Promise.all([
    prisma.professional.upsert({
      where: { id: "cm-prof-helena" },
      update: {
        businessId: business.id,
        fullName: "Dra. Helena Torres",
        role: UserRole.PROFESSIONAL,
        specialty: "Dermatologia",
        status: ProfessionalStatus.ACTIVE
      },
      create: {
        id: "cm-prof-helena",
        businessId: business.id,
        fullName: "Dra. Helena Torres",
        role: UserRole.PROFESSIONAL,
        specialty: "Dermatologia",
        status: ProfessionalStatus.ACTIVE
      }
    }),
    prisma.professional.upsert({
      where: { id: "cm-prof-lucas" },
      update: {
        businessId: business.id,
        fullName: "Dr. Lucas Freire",
        role: UserRole.PROFESSIONAL,
        specialty: "Clinica geral",
        status: ProfessionalStatus.ACTIVE
      },
      create: {
        id: "cm-prof-lucas",
        businessId: business.id,
        fullName: "Dr. Lucas Freire",
        role: UserRole.PROFESSIONAL,
        specialty: "Clinica geral",
        status: ProfessionalStatus.ACTIVE
      }
    }),
    prisma.professional.upsert({
      where: { id: "cm-prof-caio" },
      update: {
        businessId: business.id,
        fullName: "Caio Moura",
        role: UserRole.PROFESSIONAL,
        specialty: "Banho e tosa premium",
        status: ProfessionalStatus.ACTIVE
      },
      create: {
        id: "cm-prof-caio",
        businessId: business.id,
        fullName: "Caio Moura",
        role: UserRole.PROFESSIONAL,
        specialty: "Banho e tosa premium",
        status: ProfessionalStatus.ACTIVE
      }
    })
  ]);

  const services = await Promise.all([
    { id: "srv-consulta", name: "Consulta veterinaria", category: "Clinica", durationMinutes: 40, priceCents: 19000, professionalId: professionals[1].id },
    { id: "srv-banho", name: "Banho", category: "Estetica", durationMinutes: 60, priceCents: 9000, professionalId: professionals[2].id },
    { id: "srv-tosa", name: "Tosa", category: "Estetica", durationMinutes: 75, priceCents: 11500, professionalId: professionals[2].id },
    { id: "srv-vacinacao", name: "Vacinacao", category: "Preventivo", durationMinutes: 20, priceCents: 9500, professionalId: professionals[1].id },
    { id: "srv-retorno", name: "Retorno clinico", category: "Clinica", durationMinutes: 30, priceCents: 12000, professionalId: professionals[0].id },
    { id: "srv-emergencia", name: "Emergencia", category: "Urgencia", durationMinutes: 50, priceCents: 26000, professionalId: professionals[1].id }
  ].map((service) =>
    prisma.service.upsert({
      where: { id: service.id },
      update: { ...service, businessId: business.id, status: ServiceStatus.ACTIVE },
      create: { ...service, businessId: business.id, status: ServiceStatus.ACTIVE }
    })
  ));

  const customers = await Promise.all([
    { id: "cus-marina", fullName: "Marina Costa", phone: "+55 92 99991-8821", email: "marina@vetpet.local", city: "Manaus", state: "AM" },
    { id: "cus-ricardo", fullName: "Ricardo Azevedo", phone: "+55 92 99902-1122", email: "ricardo@vetpet.local", city: "Manaus", state: "AM" },
    { id: "cus-fernanda", fullName: "Fernanda Alves", phone: "+55 92 99955-6621", email: "fernanda@vetpet.local", city: "Manaus", state: "AM" }
  ].map((customer) =>
    prisma.customer.upsert({
      where: { id: customer.id },
      update: { ...customer, businessId: business.id, isActive: true },
      create: { ...customer, businessId: business.id, isActive: true }
    })
  ));

  const pets = await Promise.all([
    { id: "pet-luna", customerId: customers[0].id, name: "Luna", species: "Canina", breed: "Shih-tzu", ageYears: 4, sex: "Femea", allergies: "Proteina bovina", weightKg: "6.2" },
    { id: "pet-nino", customerId: customers[1].id, name: "Nino", species: "Felina", breed: "Siames", ageYears: 2, sex: "Macho", allergies: "Sem registro", weightKg: "4.8" },
    { id: "pet-maya", customerId: customers[2].id, name: "Maya", species: "Canina", breed: "Golden Retriever", ageYears: 7, sex: "Femea", allergies: "Penicilina", weightKg: "28.4" }
  ].map((pet) =>
    prisma.pet.upsert({
      where: { id: pet.id },
      update: { ...pet, businessId: business.id },
      create: { ...pet, businessId: business.id }
    })
  ));

  const appointments = [
    {
      id: "apt-luna-hoje",
      customerId: customers[0].id,
      petId: pets[0].id,
      professionalId: professionals[0].id,
      serviceId: services[0].id,
      startsAt: todayAt(8, 30),
      endsAt: todayAt(9, 10),
      status: AppointmentStatus.CONFIRMED,
      priceCents: 19000
    },
    {
      id: "apt-nino-hoje",
      customerId: customers[1].id,
      petId: pets[1].id,
      professionalId: professionals[0].id,
      serviceId: services[4].id,
      startsAt: todayAt(11, 40),
      endsAt: todayAt(12, 10),
      status: AppointmentStatus.PENDING,
      priceCents: 12000
    },
    {
      id: "apt-maya-semana",
      customerId: customers[2].id,
      petId: pets[2].id,
      professionalId: professionals[1].id,
      serviceId: services[3].id,
      startsAt: new Date(todayAt(16, 0).getTime() + 2 * 24 * 60 * 60 * 1000),
      endsAt: new Date(todayAt(16, 20).getTime() + 2 * 24 * 60 * 60 * 1000),
      status: AppointmentStatus.CONFIRMED,
      priceCents: 9500
    }
  ];

  for (const appointment of appointments) {
    await prisma.appointment.upsert({
      where: { id: appointment.id },
      update: { ...appointment, businessId: business.id, source: "seed" },
      create: { ...appointment, businessId: business.id, source: "seed" }
    });
  }

  const conversation = await prisma.conversation.upsert({
    where: { id: "conv-marina" },
    update: {
      businessId: business.id,
      customerId: customers[0].id,
      phone: customers[0].phone,
      aiSummary: "Cliente pediu antecipacao de consulta para Luna.",
      assignedTo: admin.id,
      optInAt: now,
      lastMessageAt: todayAt(9, 12)
    },
    create: {
      id: "conv-marina",
      businessId: business.id,
      customerId: customers[0].id,
      phone: customers[0].phone,
      aiSummary: "Cliente pediu antecipacao de consulta para Luna.",
      assignedTo: admin.id,
      optInAt: now,
      lastMessageAt: todayAt(9, 12)
    }
  });

  await Promise.all([
    prisma.message.upsert({
      where: { id: "msg-1" },
      update: {
        conversationId: conversation.id,
        direction: MessageDirection.INBOUND,
        content: "Consegue antecipar a consulta da Luna para depois das 17h?",
        status: MessageStatus.READ,
        readAt: todayAt(9, 13)
      },
      create: {
        id: "msg-1",
        conversationId: conversation.id,
        direction: MessageDirection.INBOUND,
        content: "Consegue antecipar a consulta da Luna para depois das 17h?",
        status: MessageStatus.READ,
        readAt: todayAt(9, 13)
      }
    }),
    prisma.message.upsert({
      where: { id: "msg-2" },
      update: {
        conversationId: conversation.id,
        direction: MessageDirection.OUTBOUND,
        content: "Tenho 17:20 e 17:40 disponiveis. Qual prefere?",
        status: MessageStatus.DELIVERED,
        deliveredAt: todayAt(9, 14)
      },
      create: {
        id: "msg-2",
        conversationId: conversation.id,
        direction: MessageDirection.OUTBOUND,
        content: "Tenho 17:20 e 17:40 disponiveis. Qual prefere?",
        status: MessageStatus.DELIVERED,
        deliveredAt: todayAt(9, 14)
      }
    }),
    prisma.reminder.upsert({
      where: { id: "reminder-luna-24h" },
      update: {
        businessId: business.id,
        appointmentId: "apt-luna-hoje",
        type: ReminderType.H24,
        payload: { phone: customers[0].phone, body: "Lembrete da consulta da Luna." },
        scheduledFor: new Date(todayAt(8, 30).getTime() - 24 * 60 * 60 * 1000)
      },
      create: {
        id: "reminder-luna-24h",
        businessId: business.id,
        appointmentId: "apt-luna-hoje",
        type: ReminderType.H24,
        payload: { phone: customers[0].phone, body: "Lembrete da consulta da Luna." },
        scheduledFor: new Date(todayAt(8, 30).getTime() - 24 * 60 * 60 * 1000)
      }
    }),
    prisma.aILog.upsert({
      where: { id: "ai-log-1" },
      update: {
        businessId: business.id,
        conversationId: conversation.id,
        type: AILogType.SCHEDULING,
        prompt: "Cliente quer remarcar consulta",
        response: "Sugeri dois horarios livres apos validar agenda",
        confidence: 0.91
      },
      create: {
        id: "ai-log-1",
        businessId: business.id,
        conversationId: conversation.id,
        type: AILogType.SCHEDULING,
        prompt: "Cliente quer remarcar consulta",
        response: "Sugeri dois horarios livres apos validar agenda",
        confidence: 0.91
      }
    }),
    prisma.whatsAppLog.upsert({
      where: { id: "wa-log-1" },
      update: {
        businessId: business.id,
        event: "message.delivered",
        payload: { conversationId: conversation.id, messageId: "msg-2" },
        statusCode: 200
      },
      create: {
        id: "wa-log-1",
        businessId: business.id,
        event: "message.delivered",
        payload: { conversationId: conversation.id, messageId: "msg-2" },
        statusCode: 200
      }
    })
  ]);

  console.log(`Seed concluido para ${business.name} com admin ${defaultAdminEmail}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
