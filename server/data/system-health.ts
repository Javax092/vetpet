import { prisma } from "@/lib/prisma";

import { env } from "@/lib/env";
import { getRedisStatus } from "@/server/queues";
import { decryptSecret } from "@/server/security/secret-box";

async function canQueryDatabase() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}

function tryDecryptWorkspaceToken(value?: string | null) {
  try {
    return decryptSecret(value);
  } catch {
    return null;
  }
}

export async function getSystemHealth(businessId?: string) {
  const [databaseOnline, redis] = await Promise.all([canQueryDatabase(), getRedisStatus()]);
  const workspaceCredentials = businessId
    ? await prisma.business.findUnique({
        where: { id: businessId },
        select: {
          whatsappPhone: true,
          webhookCredentials: {
            select: {
              phoneNumberId: true,
              accessToken: true,
              verifyToken: true
            }
          }
        }
      })
    : null;

  const workspaceAccessToken = tryDecryptWorkspaceToken(workspaceCredentials?.webhookCredentials?.accessToken);
  const whatsappConfigured = Boolean(
    (workspaceCredentials?.whatsappPhone &&
      workspaceCredentials.webhookCredentials?.phoneNumberId &&
      workspaceAccessToken &&
      workspaceCredentials.webhookCredentials?.verifyToken) ||
      (env.WHATSAPP_ACCESS_TOKEN && env.WHATSAPP_PHONE_NUMBER_ID && env.WHATSAPP_VERIFY_TOKEN)
  );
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
      configured: Boolean(workspaceCredentials?.webhookCredentials?.verifyToken || env.WHATSAPP_VERIFY_TOKEN),
      online: Boolean(workspaceCredentials?.webhookCredentials?.verifyToken || env.WHATSAPP_VERIFY_TOKEN),
      label: workspaceCredentials?.webhookCredentials?.verifyToken || env.WHATSAPP_VERIFY_TOKEN ? "Configurado" : "Nao configurado",
      value: workspaceCredentials?.webhookCredentials?.verifyToken || env.WHATSAPP_VERIFY_TOKEN ? "Token de verificacao presente" : "Defina WHATSAPP_VERIFY_TOKEN"
    }
  };
}
