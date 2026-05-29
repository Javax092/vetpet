import { Worker } from "bullmq";

import { sendWhatsAppMessage } from "@/server/integrations/whatsapp-client";
import { getRedis, getRedisStatus } from "@/server/queues";

async function startMessageWorker() {
  const status = await getRedisStatus();
  const redis = getRedis();

  if (!status.online || !redis) {
    console.warn("VetFlow message worker pausado: automacoes indisponiveis.");
    return;
  }

  const worker = new Worker(
    "messages",
    async (job) => {
      if (job.name !== "send-message") return;

      const data = job.data as { to: string; body: string };
      await sendWhatsAppMessage(data);
    },
    { connection: redis }
  );

  worker.on("error", (error) => {
    console.warn("VetFlow message worker pausado:", error.message);
  });

  console.log("VetFlow message worker online");
}

void startMessageWorker();
