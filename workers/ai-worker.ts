import { Worker } from "bullmq";

import { buildSchedulingReply, classifyIntent } from "@/server/ai/orchestrator";
import { enqueueOutgoingMessage } from "@/server/queues/jobs";
import { getRedis, getRedisStatus } from "@/server/queues";

async function startAIWorker() {
  const status = await getRedisStatus();
  const redis = getRedis();

  if (!status.online || !redis) {
    console.warn("VetFlow AI worker pausado: automacoes indisponiveis.");
    return;
  }

  const worker = new Worker(
    "ai",
    async (job) => {
      if (job.name !== "respond-message") return;

      const data = job.data as { message?: string; to?: string };
      const intent = await classifyIntent(data.message ?? "");
      const body =
        intent.intent === "schedule"
          ? (await buildSchedulingReply(data.message ?? "")).reply
          : "Sua solicitacao foi recebida e sera tratada com contexto seguro pelo VetFlow.";

      if (data.to) {
        await enqueueOutgoingMessage({ to: data.to, body });
      }
    },
    { connection: redis }
  );

  worker.on("error", (error) => {
    console.warn("VetFlow AI worker pausado:", error.message);
  });

  console.log("VetFlow AI worker online");
}

void startAIWorker();
