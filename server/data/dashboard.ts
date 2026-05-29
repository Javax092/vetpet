import { AppointmentStatus } from "@prisma/client";

import { prisma } from "@/lib/prisma";

export function createDashboardFallback() {
  return {
    appointmentsToday: [],
    upcomingAppointments: [],
    recentCustomers: [],
    recentPets: [],
    recentMessages: 0,
    recentConversations: [],
    revenue: 0,
    attendanceRate: 0,
    weeklyByDay: Array.from({ length: 7 }).map((_, index) => {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - date.getDay() + index);
      return { date, count: 0 };
    })
  };
}

export async function getDashboardData(businessId: string) {
  const now = new Date();
  const dayStart = new Date(now);
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(now);
  dayEnd.setHours(23, 59, 59, 999);
  const weekStart = new Date(dayStart);
  weekStart.setDate(dayStart.getDate() - dayStart.getDay());

  try {
    const [
      appointmentsToday,
      upcomingAppointments,
      recentCustomers,
      recentPets,
      recentMessages,
      recentConversations,
      weeklyAppointments,
      completedOrConfirmedCount,
      noShowCount
    ] = await Promise.all([
      prisma.appointment.findMany({
        where: { businessId, startsAt: { gte: dayStart, lte: dayEnd } },
        include: { pet: true, customer: true, professional: true, service: true },
        orderBy: { startsAt: "asc" }
      }),
      prisma.appointment.findMany({
        where: { businessId, startsAt: { gte: now }, status: { not: AppointmentStatus.CANCELLED } },
        include: { pet: true, customer: true, professional: true, service: true },
        orderBy: { startsAt: "asc" },
        take: 6
      }),
      prisma.customer.findMany({
        where: { businessId, isActive: true },
        include: { _count: { select: { pets: true } }, appointments: { orderBy: { startsAt: "desc" }, take: 1 } },
        orderBy: { createdAt: "desc" },
        take: 5
      }),
      prisma.pet.findMany({
        where: { businessId },
        include: { customer: true, appointments: { orderBy: { startsAt: "desc" }, take: 1 } },
        orderBy: { createdAt: "desc" },
        take: 5
      }),
      prisma.message.count({
        where: { conversation: { businessId }, createdAt: { gte: dayStart, lte: dayEnd } }
      }),
      prisma.conversation.findMany({
        where: { businessId },
        include: {
          customer: true,
          messages: { orderBy: { createdAt: "desc" }, take: 1 }
        },
        orderBy: { updatedAt: "desc" },
        take: 5
      }),
      prisma.appointment.groupBy({
        by: ["startsAt"],
        where: { businessId, startsAt: { gte: weekStart } },
        _count: { _all: true }
      }),
      prisma.appointment.count({
        where: { businessId, startsAt: { gte: dayStart, lte: dayEnd }, status: { in: [AppointmentStatus.CONFIRMED, AppointmentStatus.COMPLETED, AppointmentStatus.IN_PROGRESS, AppointmentStatus.CHECKED_IN] } }
      }),
      prisma.appointment.count({
        where: { businessId, startsAt: { gte: dayStart, lte: dayEnd }, status: AppointmentStatus.NO_SHOW }
      })
    ]);

    const revenue = appointmentsToday.reduce((sum, item) => sum + item.priceCents, 0);
    const attendanceBase = completedOrConfirmedCount + noShowCount;
    const attendanceRate = attendanceBase === 0 ? 0 : (completedOrConfirmedCount / attendanceBase) * 100;

    const weeklyByDay = Array.from({ length: 7 }).map((_, index) => {
      const date = new Date(weekStart);
      date.setDate(weekStart.getDate() + index);
      const count = weeklyAppointments.filter((item) => {
        const value = new Date(item.startsAt);
        return value.toDateString() === date.toDateString();
      }).reduce((sum, item) => sum + item._count._all, 0);
      return { date, count };
    });

    return {
      appointmentsToday,
      upcomingAppointments,
      recentCustomers,
      recentPets,
      recentMessages,
      recentConversations,
      revenue,
      attendanceRate,
      weeklyByDay
    };
  } catch (error) {
    console.error(`[dashboard] Failed to load business ${businessId}:`, error);
    return createDashboardFallback();
  }
}
