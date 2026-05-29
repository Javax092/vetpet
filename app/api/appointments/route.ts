import { NextRequest, NextResponse } from "next/server";

import { findAvailableSlots } from "@/server/domain/appointments";
import { requireApiSession, apiErrorResponse } from "@/server/http";
import { z } from "zod";

const schema = z.object({ requestedDate: z.string(), durationMinutes: z.number().min(10).max(300) });

export async function POST(request: NextRequest) {
  try {
    await requireApiSession();
    const input = schema.parse(await request.json());
    const suggestions = findAvailableSlots({
      requestedDate: input.requestedDate,
      durationMinutes: input.durationMinutes,
      openingHour: 8,
      closingHour: 18,
      existing: [
        { startsAt: new Date(`${input.requestedDate}T09:00:00`), endsAt: new Date(`${input.requestedDate}T09:40:00`) },
        { startsAt: new Date(`${input.requestedDate}T14:00:00`), endsAt: new Date(`${input.requestedDate}T15:00:00`) }
      ]
    });

    return NextResponse.json({
      availableSlots: suggestions.map((slot) => ({
        startsAt: slot.startsAt.toISOString(),
        endsAt: slot.endsAt.toISOString()
      }))
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
