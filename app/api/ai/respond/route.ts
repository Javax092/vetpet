import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { buildSchedulingReply, classifyIntent } from "@/server/ai/orchestrator";
import { apiErrorResponse, requireApiRole } from "@/server/http";
import { enqueueAIMessage } from "@/server/queues/jobs";

const schema = z.object({
  message: z.string().min(3),
  conversationId: z.string().optional(),
  requestedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  serviceId: z.string().trim().min(1).optional(),
  professionalId: z.string().trim().min(1).optional()
});

export async function POST(request: NextRequest) {
  try {
    const session = await requireApiRole(["ADMIN", "ATTENDANT", "PROFESSIONAL"]);
    const input = schema.parse(await request.json());
    const intent = await classifyIntent(input.message);

    if (intent.intent === "schedule") {
      const result = await buildSchedulingReply({
        businessId: session.business.id,
        message: input.message,
        requestedDate: input.requestedDate,
        serviceId: input.serviceId,
        professionalId: input.professionalId
      });
      return NextResponse.json({
        intent,
        result
      });
    }

    await enqueueAIMessage(input);
    return NextResponse.json({
      intent,
      result: {
        reply: intent.intent === "emergency"
          ? "Identifiquei possivel emergencia. Vou encaminhar agora para atendimento humano prioritario."
          : "Recebi sua solicitacao e vou seguir com o fluxo seguro do VetPet."
      }
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
