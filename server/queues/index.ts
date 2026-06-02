import { Queue } from "bullmq";
import type { ConnectionOptions } from "bullmq";
import IORedis from "ioredis";

let redisClient: IORedis | null = null;
let messageQueueInstance: Queue | null = null;
let aiQueueInstance: Queue | null = null;
let reminderQueueInstance: Queue | null = null;
let returnCampaignQueueInstance: Queue | null = null;
let lastRedisLogAt = 0;
let redisStatusCache: RedisStatus | null = null;
let redisStatusCheckedAt = 0;
let redisStatusPromise: Promise<RedisStatus> | null = null;

export type RedisStatus = {
  configured: boolean;
  online: boolean;
  state: "online" | "offline" | "unconfigured";
  label: string;
  value: string;
  reason: string;
};

function getRedisUrl() {
  const redisUrl = process.env.REDIS_URL?.trim();
  return redisUrl && redisUrl.length > 0 ? redisUrl : null;
}

export function isRedisEnabled() {
  return Boolean(getRedisUrl());
}

export function getBullConnectionOptions(): ConnectionOptions | null {
  const redisUrl = getRedisUrl();

  if (!redisUrl) {
    return null;
  }

  return {
    url: redisUrl,
    maxRetriesPerRequest: null,
    enableReadyCheck: false
  } as ConnectionOptions;
}

function resetQueues() {
  messageQueueInstance = null;
  aiQueueInstance = null;
  reminderQueueInstance = null;
  returnCampaignQueueInstance = null;
}

function logRedisIssue(message: string, error?: unknown) {
  const now = Date.now();

  if (now - lastRedisLogAt < 60_000) {
    return;
  }

  lastRedisLogAt = now;
  console.warn(message, error instanceof Error ? error.message : error ?? "");
}

function bindRedisLifecycle(client: IORedis) {
  client.on("error", (error) => {
    redisStatusCache = {
      configured: true,
      online: false,
      state: "offline",
      label: "Recursos automáticos indisponíveis",
      value: "Redis configurado, mas indisponível",
      reason: error.message
    };
    redisStatusCheckedAt = Date.now();
    logRedisIssue("[queues] Redis indisponivel. Recursos automaticos indisponiveis.", error);
  });

  const clearIfCurrent = () => {
    if (redisClient === client) {
      redisClient = null;
      resetQueues();
    }
  };

  client.on("close", clearIfCurrent);
  client.on("end", clearIfCurrent);
}

function createRedisClient(redisUrl: string) {
  const client = new IORedis(redisUrl, {
    maxRetriesPerRequest: null,
    lazyConnect: true,
    enableOfflineQueue: false,
    connectTimeout: 1_000,
    retryStrategy: () => null
  });

  bindRedisLifecycle(client);
  return client;
}

export function getRedis() {
  const redisUrl = getRedisUrl();

  if (!redisUrl) {
    return null;
  }

  if (!redisClient || ["close", "end"].includes(redisClient.status)) {
    redisClient = createRedisClient(redisUrl);
  }

  return redisClient;
}

export async function getRedisStatus(): Promise<RedisStatus> {
  const redisUrl = getRedisUrl();

  if (!redisUrl) {
    return {
      configured: false,
      online: false,
      state: "unconfigured",
      label: "Recursos automáticos indisponíveis",
      value: "REDIS_URL não configurado",
      reason: "Configure o Redis para ativar WhatsApp, IA e lembretes automáticos."
    };
  }

  const now = Date.now();

  if (redisStatusCache && now - redisStatusCheckedAt < 5_000) {
    return redisStatusCache;
  }

  if (redisStatusPromise) {
    return redisStatusPromise;
  }

  redisStatusPromise = (async () => {
    const client = new IORedis(redisUrl, {
      lazyConnect: true,
      enableOfflineQueue: false,
      maxRetriesPerRequest: 1,
      connectTimeout: 1_000,
      retryStrategy: () => null
    });

    client.on("error", () => undefined);

    try {
      await client.connect();
      const response = await client.ping();
      const online = response === "PONG";

      redisStatusCache = {
        configured: true,
        online,
        state: online ? "online" : "offline",
        label: online ? "Recursos automáticos ativos" : "Recursos automáticos indisponíveis",
        value: online ? "Redis online" : "Redis configurado, mas indisponível",
        reason: online ? "Filas automáticas prontas." : "Configure o Redis para ativar WhatsApp, IA e lembretes automáticos."
      };

      await client.quit();
      return redisStatusCache;
    } catch (error) {
      client.disconnect();
      logRedisIssue("[queues] Health check do Redis falhou. Recursos automaticos indisponiveis.", error);

      redisStatusCache = {
        configured: true,
        online: false,
        state: "offline",
        label: "Recursos automáticos indisponíveis",
        value: "Redis configurado, mas indisponível",
        reason: "Configure o Redis para ativar WhatsApp, IA e lembretes automáticos."
      };

      return redisStatusCache;
    } finally {
      redisStatusCheckedAt = Date.now();
      redisStatusPromise = null;
    }
  })();

  return redisStatusPromise;
}

export function getMessageQueue() {
  if (!messageQueueInstance) {
    const connection = getBullConnectionOptions();
    if (!connection) return null;

    messageQueueInstance = new Queue("messages", {
      connection,
      defaultJobOptions: {
        removeOnComplete: 200,
        attempts: 5,
        backoff: {
          type: "exponential",
          delay: 3_000
        }
      }
    });
  }

  return messageQueueInstance;
}

export function getAIQueue() {
  if (!aiQueueInstance) {
    const connection = getBullConnectionOptions();
    if (!connection) return null;

    aiQueueInstance = new Queue("ai", {
      connection,
      defaultJobOptions: {
        removeOnComplete: 200,
        attempts: 3
      }
    });
  }

  return aiQueueInstance;
}

export function getReminderQueue() {
  if (!reminderQueueInstance) {
    const connection = getBullConnectionOptions();
    if (!connection) return null;

    reminderQueueInstance = new Queue("reminders", {
      connection,
      defaultJobOptions: {
        removeOnComplete: 500,
        attempts: 5
      }
    });
  }

  return reminderQueueInstance;
}

export function getReturnCampaignQueue() {
  if (!returnCampaignQueueInstance) {
    const connection = getBullConnectionOptions();
    if (!connection) return null;

    returnCampaignQueueInstance = new Queue("return-campaign-queue", {
      connection,
      defaultJobOptions: {
        removeOnComplete: 500,
        attempts: 5,
        backoff: {
          type: "exponential",
          delay: 3_000
        }
      }
    });
  }

  return returnCampaignQueueInstance;
}
