import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { getAvailableAppointmentSlots } from "@/server/data/availability";
import { apiErrorResponse, requireApiRole } from "@/server/http";

const schema = z.object({
  requestedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Informe uma data no formato YYYY-MM-DD."),
  serviceId: z.string().trim().min(1, "Informe o servico."),
  professionalId: z.string().trim().min(1).optional()
});

export async function POST(request: NextRequest) {
  try {
    const session = await requireApiRole(["ADMIN", "ATTENDANT", "PROFESSIONAL"]);
    const input = schema.parse(await request.json());
    const suggestions = await getAvailableAppointmentSlots(session.business.id, input);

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
