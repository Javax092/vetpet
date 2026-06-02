import { AppointmentStatus, ServiceStatus } from "@prisma/client";

import { prisma } from "@/lib/prisma";

function startOfDay(date: Date) {
  const value = new Date(date);
  value.setHours(0, 0, 0, 0);
  return value;
}

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function addDays(date: Date, days: number) {
  const value = new Date(date);
  value.setDate(value.getDate() + days);
  return value;
}

export async function getReportsData(businessId: string) {
  const now = new Date();
  const todayStart = startOfDay(now);
  const tomorrowStart = addDays(todayStart, 1);
  const monthStart = startOfMonth(now);
  const nextMonthStart = new Date(now.getFullYear(), now.getMonth() + 1, 1);

  const [
    customerCount,
    petCount,
    activeServiceCount,
    professionalCount,
    todayAppointments,
    monthAppointments,
    completedMonth,
    cancelledMonth,
    noShowMonth,
    revenueMonth,
    servicesPerformance,
    professionalsPerformance
  ] = await Promise.all([
    prisma.customer.count({ where: { businessId, isActive: true } }),
    prisma.pet.count({ where: { businessId } }),
    prisma.service.count({ where: { businessId, status: ServiceStatus.ACTIVE } }),
    prisma.professional.count({ where: { businessId } }),
    prisma.appointment.count({
      where: { businessId, startsAt: { gte: todayStart, lt: tomorrowStart } }
    }),
    prisma.appointment.count({
      where: { businessId, startsAt: { gte: monthStart, lt: nextMonthStart } }
    }),
    prisma.appointment.count({
      where: { businessId, startsAt: { gte: monthStart, lt: nextMonthStart }, status: AppointmentStatus.COMPLETED }
    }),
    prisma.appointment.count({
      where: { businessId, startsAt: { gte: monthStart, lt: nextMonthStart }, status: AppointmentStatus.CANCELLED }
    }),
    prisma.appointment.count({
      where: { businessId, startsAt: { gte: monthStart, lt: nextMonthStart }, status: AppointmentStatus.NO_SHOW }
    }),
    prisma.appointment.aggregate({
      where: {
        businessId,
        startsAt: { gte: monthStart, lt: nextMonthStart },
        status: { notIn: [AppointmentStatus.CANCELLED, AppointmentStatus.NO_SHOW] }
      },
      _sum: { priceCents: true }
    }),
    prisma.service.findMany({
      where: { businessId, status: { not: ServiceStatus.ARCHIVED } },
      select: {
        id: true,
        name: true,
        category: true,
        priceCents: true,
        durationMinutes: true,
        _count: {
          select: {
            appointments: {
              where: { startsAt: { gte: monthStart, lt: nextMonthStart } }
            }
          }
        }
      },
      orderBy: { name: "asc" },
      take: 8
    }),
    prisma.professional.findMany({
      where: { businessId },
      select: {
        id: true,
        fullName: true,
        specialty: true,
        _count: {
          select: {
            appointments: {
              where: { startsAt: { gte: monthStart, lt: nextMonthStart } }
            }
          }
        }
      },
      orderBy: { fullName: "asc" },
      take: 8
    })
  ]);

  const monthBase = completedMonth + cancelledMonth + noShowMonth;
  const attendanceRate = monthBase === 0 ? 0 : Math.round((completedMonth / monthBase) * 100);

  return {
    period: {
      monthStart,
      nextMonthStart
    },
    summary: {
      customerCount,
      petCount,
      activeServiceCount,
      professionalCount,
      todayAppointments,
      monthAppointments,
      completedMonth,
      cancelledMonth,
      noShowMonth,
      attendanceRate,
      revenueMonthCents: revenueMonth._sum.priceCents ?? 0
    },
    servicesPerformance,
    professionalsPerformance
  };
}
