import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { buildSchedulingReply, classifyIntent } from "@/server/ai/orchestrator";
import { apiErrorResponse, requireApiSession } from "@/server/http";
import { enqueueAIMessage } from "@/server/queues/jobs";

const schema = z.object({
  message: z.string().min(3),
  conversationId: z.string().optional()
});

export async function POST(request: NextRequest) {
  try {
    await requireApiSession();
    const input = schema.parse(await request.json());
    const intent = await classifyIntent(input.message);

    if (intent.intent === "schedule") {
      const result = await buildSchedulingReply(input.message);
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
          : "Recebi sua solicitacao e vou seguir com o fluxo seguro do VetFlow."
      }
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
