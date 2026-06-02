import OpenAI from "openai";

import { env } from "@/lib/env";
import { getAvailableAppointmentSlots } from "@/server/data/availability";

const client = env.OPENAI_API_KEY ? new OpenAI({ apiKey: env.OPENAI_API_KEY }) : null;

const policy = [
  "Voce opera o VetPet para clinicas veterinarias.",
  "Nunca invente horario.",
  "Nunca confirme agendamento sem validar disponibilidade.",
  "Nunca confirme horario ocupado.",
  "Se detectar emergencia, encaminhe humano imediatamente.",
  "Se faltar contexto, faca perguntas curtas e objetivas."
].join(" ");

export async function classifyIntent(message: string) {
  if (!client) {
    if (/vomit|vomito|sangue|convuls|urgente/i.test(message)) return { intent: "emergency", confidence: 0.91 };
    if (/remar|mudar|trocar/i.test(message)) return { intent: "reschedule", confidence: 0.88 };
    if (/cancel/i.test(message)) return { intent: "cancel", confidence: 0.87 };
    if (/agenda|horario|marcar/i.test(message)) return { intent: "schedule", confidence: 0.9 };
    return { intent: "faq", confidence: 0.61 };
  }

  const completion = await client.responses.create({
    model: env.OPENAI_MODEL,
    input: `${policy}\nClassifique a intencao desta mensagem em one-word label: schedule, reschedule, cancel, faq, emergency.\nMensagem: ${message}`
  });

  const intent = completion.output_text.trim().toLowerCase();
  return { intent, confidence: 0.8 };
}

export async function buildSchedulingReply({
  businessId,
  message,
  requestedDate,
  serviceId,
  professionalId
}: {
  businessId: string;
  message: string;
  requestedDate?: string;
  serviceId?: string;
  professionalId?: string;
}) {
  if (!requestedDate || !serviceId) {
    return {
      context: message,
      suggestions: [],
      reply: "Para sugerir horarios com seguranca, preciso que a data e o servico estejam definidos. Nao vou sugerir horarios sem validar a agenda real."
    };
  }

  const slots = await getAvailableAppointmentSlots(businessId, {
    requestedDate,
    serviceId,
    professionalId
  });

  const firstSlots = slots.slice(0, 3).map((slot) => slot.startsAt.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }));

  if (firstSlots.length === 0) {
    return {
      context: message,
      suggestions: [],
      reply: "Nao encontrei horarios livres para essa data e servico. Posso verificar outra data ou encaminhar para atendimento humano."
    };
  }

  return {
    context: message,
    suggestions: firstSlots,
    reply: `Tenho estes horarios livres e validados para consulta: ${firstSlots.join(", ")}. Qual voce prefere?`
  };
}
