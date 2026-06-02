import { Worker } from "bullmq";

import { processReturnCampaignJob } from "@/server/data/retention";
import { getBullConnectionOptions, getRedisStatus } from "@/server/queues";

async function startReturnCampaignWorker() {
  const status = await getRedisStatus();
  const connection = getBullConnectionOptions();

  if (!status.online || !connection) {
    console.warn("VetPet return campaign worker pausado: automacoes indisponiveis.");
    return;
  }

  const worker = new Worker(
    "return-campaign-queue",
    async (job) => {
      if (job.name !== "send-return-campaign") return;

      const data = job.data as { logId: string };
      await processReturnCampaignJob(data);
    },
    { connection }
  );

  worker.on("error", (error) => {
    console.warn("VetPet return campaign worker pausado:", error.message);
  });

  console.log("VetPet return campaign worker online");
}

void startReturnCampaignWorker();
