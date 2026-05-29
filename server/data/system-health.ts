import { prisma } from "@/lib/prisma";

import { env } from "@/lib/env";
import { getRedisStatus } from "@/server/queues";

async function canQueryDatabase() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}

export async function getSystemHealth() {
  const [databaseOnline, redis] = await Promise.all([canQueryDatabase(), getRedisStatus()]);

  const whatsappConfigured = Boolean(env.WHATSAPP_ACCESS_TOKEN && env.WHATSAPP_PHONE_NUMBER_ID && env.WHATSAPP_VERIFY_TOKEN);
  const openAIConfigured = Boolean(env.OPENAI_API_KEY);

  return {
    database: {
      configured: true,
      online: databaseOnline,
      label: databaseOnline ? "Conexao saudavel" : "Servico offline",
      value: "PostgreSQL principal"
    },
    redis: {
      configured: redis.configured,
      online: redis.online,
      label: redis.label,
      value: redis.value,
      reason: redis.reason
    },
    whatsapp: {
      configured: whatsappConfigured,
      online: whatsappConfigured,
      label: whatsappConfigured ? "Configurado" : "Nao configurado",
      value: whatsappConfigured ? "Cloud API pronta para uso" : "Configure token, verify token e phone ID"
    },
    openai: {
      configured: openAIConfigured,
      online: openAIConfigured,
      label: openAIConfigured ? "Configurado" : "Nao configurado",
      value: openAIConfigured ? env.OPENAI_MODEL : "Configure OPENAI_API_KEY para ativar"
    },
    webhook: {
      configured: Boolean(env.WHATSAPP_VERIFY_TOKEN),
      online: Boolean(env.WHATSAPP_VERIFY_TOKEN),
      label: env.WHATSAPP_VERIFY_TOKEN ? "Configurado" : "Nao configurado",
      value: env.WHATSAPP_VERIFY_TOKEN ? "Token de verificacao presente" : "Defina WHATSAPP_VERIFY_TOKEN"
    }
  };
}
