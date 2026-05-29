import { Worker } from "bullmq";

import { processReminderJob } from "@/server/data/reminders";
import { getRedis, getRedisStatus } from "@/server/queues";

async function startReminderWorker() {
  const status = await getRedisStatus();
  const redis = getRedis();

  if (!status.online || !redis) {
    console.warn("VetFlow reminder worker pausado: automacoes indisponiveis.");
    return;
  }

  const worker = new Worker(
    "reminders",
    async (job) => {
      if (job.name !== "send-reminder") return;

      const data = job.data as { reminderId: string; scheduledFor?: string };
      await processReminderJob(data);
    },
    { connection: redis }
  );

  worker.on("error", (error) => {
    console.warn("VetFlow reminder worker pausado:", error.message);
  });

  console.log("VetFlow reminder worker online");
}

void startReminderWorker();
