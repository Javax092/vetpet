import { Worker } from "bullmq";

import { sendWhatsAppMessage } from "@/server/integrations/whatsapp-client";
import { getBullConnectionOptions, getRedisStatus } from "@/server/queues";

async function startMessageWorker() {
  const status = await getRedisStatus();
  const connection = getBullConnectionOptions();

  if (!status.online || !connection) {
    console.warn("VetPet message worker pausado: automacoes indisponiveis.");
    return;
  }

  const worker = new Worker(
    "messages",
    async (job) => {
      if (job.name !== "send-message") return;

      const data = job.data as { to: string; body: string };
      await sendWhatsAppMessage(data);
    },
    { connection }
  );

  worker.on("error", (error) => {
    console.warn("VetPet message worker pausado:", error.message);
  });

  console.log("VetPet message worker online");
}

void startMessageWorker();
