import { getAIQueue, getMessageQueue, getRedisStatus, getReminderQueue } from "@/server/queues";

export function getOfflineQueueOverview(reason = "Recursos automáticos indisponíveis") {
  return [
    { name: "Mensagens aguardando", queued: 0, processing: 0, eta: reason, healthy: false },
    { name: "Atendimento assistido", queued: 0, processing: 0, eta: reason, healthy: false },
    { name: "Lembretes automáticos", queued: 0, processing: 0, eta: reason, healthy: false }
  ];
}

export async function getQueueHealthSafe() {
  try {
    const redis = await getRedisStatus();

    if (!redis.online) {
      return getOfflineQueueOverview(redis.state === "unconfigured" ? "Não configurado" : "Recursos automáticos indisponíveis");
    }

    const messageQueue = getMessageQueue();
    const aiQueue = getAIQueue();
    const reminderQueue = getReminderQueue();

    if (!messageQueue || !aiQueue || !reminderQueue) {
      return getOfflineQueueOverview("Recursos automáticos indisponíveis");
    }

    const [messageCounts, aiCounts, reminderCounts] = await Promise.all([
      messageQueue.getJobCounts("waiting", "active"),
      aiQueue.getJobCounts("waiting", "active"),
      reminderQueue.getJobCounts("waiting", "active")
    ]);

    return [
      { name: "Mensagens aguardando", queued: messageCounts.waiting ?? 0, processing: messageCounts.active ?? 0, eta: "ao vivo", healthy: true },
      { name: "Atendimento assistido", queued: aiCounts.waiting ?? 0, processing: aiCounts.active ?? 0, eta: "ao vivo", healthy: true },
      { name: "Lembretes automáticos", queued: reminderCounts.waiting ?? 0, processing: reminderCounts.active ?? 0, eta: "ao vivo", healthy: true }
    ];
  } catch {
    return getOfflineQueueOverview("Recursos automáticos indisponíveis");
  }
}

export const getQueueOverview = getQueueHealthSafe;
