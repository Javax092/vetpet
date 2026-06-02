import { Worker } from "bullmq";

import { processReminderJob } from "@/server/data/reminders";
import { getBullConnectionOptions, getRedisStatus } from "@/server/queues";

async function startReminderWorker() {
  const status = await getRedisStatus();
  const connection = getBullConnectionOptions();

  if (!status.online || !connection) {
    console.warn("VetPet reminder worker pausado: automacoes indisponiveis.");
    return;
  }

  const worker = new Worker(
    "reminders",
    async (job) => {
      if (job.name !== "send-reminder") return;

      const data = job.data as { reminderId: string; scheduledFor?: string };
      await processReminderJob(data);
    },
    { connection }
  );

  worker.on("error", (error) => {
    console.warn("VetPet reminder worker pausado:", error.message);
  });

  console.log("VetPet reminder worker online");
}

void startReminderWorker();
