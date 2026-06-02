import { getAIQueue, getMessageQueue, getReminderQueue, getReturnCampaignQueue } from "@/server/queues";

export async function enqueueOutgoingMessage(payload: Record<string, unknown>) {
  try {
    const queue = getMessageQueue();
    return queue ? queue.add("send-message", payload) : null;
  } catch {
    return null;
  }
}

export async function enqueueAIMessage(payload: Record<string, unknown>) {
  try {
    const queue = getAIQueue();
    return queue ? queue.add("respond-message", payload) : null;
  } catch {
    return null;
  }
}

export async function enqueueReminder(payload: Record<string, unknown>, delayMs: number) {
  try {
    const queue = getReminderQueue();
    return queue
      ? queue.add("send-reminder", payload, {
          delay: delayMs,
          jobId:
            typeof payload.reminderId === "string" && typeof payload.scheduledFor === "string"
              ? `reminder:${payload.reminderId}:${payload.scheduledFor}`
              : undefined
        })
      : null;
  } catch {
    return null;
  }
}

export async function enqueueReturnCampaign(payload: Record<string, unknown>) {
  try {
    const queue = getReturnCampaignQueue();
    return queue
      ? queue.add("send-return-campaign", payload, {
          jobId: typeof payload.logId === "string" ? `return:${payload.logId}` : undefined
        })
      : null;
  } catch {
    return null;
  }
}
