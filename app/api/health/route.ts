import { NextResponse } from "next/server";

import { getSystemHealth } from "@/server/data/system-health";

export async function GET() {
  const health = await getSystemHealth();

  return NextResponse.json({
    app: "VetFlow",
    status: health.database.online ? "ok" : "degraded",
    modules: {
      frontend: "up",
      backend: health.database.online ? "up" : "degraded",
      database: health.database.label,
      redis: health.redis.label,
      ai: health.openai.label,
      whatsapp: health.whatsapp.label,
      webhook: health.webhook.label
    }
  });
}
