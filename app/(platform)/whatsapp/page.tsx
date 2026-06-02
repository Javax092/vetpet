import { CheckCheck, MessageCircleMore, Phone, Waypoints } from "lucide-react";

import {
  saveWhatsAppConfigAction,
  sendWhatsAppTestMessageAction,
  testWhatsAppConnectionAction
} from "@/app/actions/crud";
import { PageShell } from "@/components/app/page-shell";
import { ConversationsPanel } from "@/components/dashboard/conversations-panel";
import { ActionForm } from "@/components/forms/action-form";
import { Field, TextArea, TextInput } from "@/components/forms/field";
import { Card, CardHeader } from "@/components/ui/card";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { CopyButton } from "@/components/ui/copy-button";
import { EmptyState } from "@/components/ui/empty-state";
import { HealthStatusCard } from "@/components/ui/health-status-card";
import { OperationalCard } from "@/components/ui/operational-card";
import { SectionHeader } from "@/components/ui/section-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { SubmitButton } from "@/components/ui/submit-button";
import { formatDateTime } from "@/lib/format";
import { requireRole } from "@/server/auth/guards";
import { requireBusiness } from "@/server/auth/session";
import { getWhatsAppWorkspace } from "@/server/data/whatsapp";

function logTone(status: "success" | "warning" | "error") {
  if (status === "success") return "healthy" as const;
  if (status === "warning") return "warning" as const;
  return "offline" as const;
}

export default async function WhatsAppPage() {
  await requireRole(["ADMIN"]);
  const business = await requireBusiness();
  const workspace = await getWhatsAppWorkspace(business.id);

  return (
    <PageShell title="Central de Atendimento" subtitle="WhatsApp da clinica com tutores, pets, retornos e mensagens importantes em uma jornada simples.">
      <SectionHeader
        eyebrow="Atendimento veterinario"
        title="WhatsApp com contexto de tutor e pet"
        detail="A clínica acompanha conversas, testes e histórico com linguagem simples para a recepção."
      />

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <OperationalCard
          title="Canal da clinica"
          value={workspace.status.label}
          detail="Leitura real do atendimento via WhatsApp"
          context={workspace.status.helper}
          tone="primary"
          status={{ label: workspace.status.label, tone: workspace.status.tone }}
          icon={<MessageCircleMore className="size-5" />}
        />
        <OperationalCard
          title="Prontidao do atendimento"
          value={`${workspace.checklist.filter((item) => item.done).length}/4`}
          detail="Etapas concluidas para ativar o canal"
          context="Numero, credenciais, webhook e mensagem teste"
          tone="success"
          status={{ label: workspace.checklist.every((item) => item.done) ? "Pronto" : "Em andamento", tone: workspace.checklist.every((item) => item.done) ? "healthy" : "warning" }}
          icon={<CheckCheck className="size-5" />}
        />
        <OperationalCard
          title="Numero da clinica"
          value={workspace.business.whatsappPhone ?? "Pendente"}
          detail="Numero principal usado pela equipe"
          context="Ajuste se o canal oficial mudar"
          tone="neutral"
          status={{ label: workspace.business.whatsappPhone ? "Salvo" : "Pendente", tone: workspace.business.whatsappPhone ? "healthy" : "warning" }}
          icon={<Phone className="size-5" />}
        />
        <OperationalCard
          title="Eventos recentes"
          value={String(workspace.logs.length)}
          detail="Testes, envios e conversas recentes"
          context="Histórico de atendimento da clínica"
          tone="warning"
          status={{ label: workspace.logs[0]?.event ?? "Sem eventos", tone: workspace.logs[0]?.status ? logTone(workspace.logs[0].status) : "info" }}
          icon={<Waypoints className="size-5" />}
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[0.92fr_1.08fr]">
        <Card>
          <CardHeader
            eyebrow="Checklist"
            title="Prepare a recepcao em quatro passos"
            detail="Salve, valide e envie um teste para deixar o atendimento pronto."
          />
          <div className="space-y-3 p-5">
            {workspace.checklist.map((item) => (
              <div key={item.label} className="premium-hover rounded-lg border border-slate-100 bg-slate-50/80 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-slate-900">{item.label}</p>
                    <p className="mt-1 text-sm text-slate-500">{item.helper}</p>
                  </div>
                  <StatusBadge status={item.done ? "healthy" : "warning"} label={item.done ? "Ok" : "Pendente"} />
                </div>
              </div>
            ))}

            <div className="rounded-lg border border-slate-100 bg-white p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Endereço de recebimento</p>
              <p className="mt-2 break-all text-sm font-medium text-slate-900">{workspace.webhookUrl}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <CopyButton value={workspace.webhookUrl} />
              </div>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader
            eyebrow="Configuracao"
            title="Canal oficial da clinica"
            detail="O token salvo fica mascarado. So envie um novo token quando quiser substituir o atual."
          />
          <div className="p-5">
            <ActionForm action={saveWhatsAppConfigAction} className="grid gap-4 md:grid-cols-2">
              <Field label="Numero da clinica">
                <TextInput name="clinicPhone" defaultValue={workspace.config.clinicPhone} placeholder="+55 11 99999-0000" />
              </Field>
              <Field label="Identificador do número">
                <TextInput name="phoneNumberId" defaultValue={workspace.config.phoneNumberId} placeholder="Identificador informado pela Meta" />
              </Field>
              <Field label="Chave de acesso" className="md:col-span-2">
                <TextInput name="accessToken" type="password" placeholder={workspace.maskedAccessToken !== "Nao configurado" ? `Chave salva: ${workspace.maskedAccessToken}` : "Cole aqui a chave de acesso"} />
              </Field>
              <Field label="Chave de validação">
                <TextInput name="verifyToken" defaultValue={workspace.config.verifyToken} placeholder="Chave usada para validar recebimentos" />
              </Field>
              <Field label="Segredo do aplicativo opcional">
                <TextInput name="appSecret" type="password" defaultValue={workspace.config.appSecret} placeholder="Usado para reforçar a validação do canal" />
              </Field>
              <SubmitButton className="md:col-span-2" pendingLabel="Salvando configuracao...">Salvar configuracao</SubmitButton>
            </ActionForm>
          </div>
        </Card>
      </section>

      <section className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <Card>
          <CardHeader
            eyebrow="Validacao"
            title="Teste de atendimento"
            detail="Marca como conectado apenas quando a chamada real para a Meta responde sem erro."
          />
          <div className="grid gap-4 p-5 md:grid-cols-2">
            <HealthStatusCard
              label="Estado atual"
              value={workspace.status.label}
              helper={workspace.status.helper}
              status={{ label: workspace.status.label, tone: workspace.status.tone }}
            />
            <HealthStatusCard
              label="Chave de acesso"
              value={workspace.maskedAccessToken}
              helper="A chave não aparece completa na interface."
              status={{ label: workspace.maskedAccessToken === "Nao configurado" ? "Pendente" : "Mascarado", tone: workspace.maskedAccessToken === "Nao configurado" ? "warning" : "healthy" }}
            />
            <div className="md:col-span-2">
              <ActionForm action={testWhatsAppConnectionAction} className="space-y-3">
                <div className="rounded-lg border border-slate-100 bg-slate-50/80 p-4 text-sm text-slate-600">
                  Use este passo logo depois de salvar as chaves. Se falhar, o VetPet registra o erro e mostra que o atendimento ainda não está pronto.
                </div>
                <SubmitButton pendingLabel="Testando conexao..." className="bg-slate-950">
                  Testar conexao
                </SubmitButton>
              </ActionForm>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader
            eyebrow="Mensagem teste"
            title="Envie uma mensagem teste"
            detail="O envio pede confirmacao antes de disparar e grava o resultado no historico."
          />
          <div className="p-5">
            <ActionForm action={sendWhatsAppTestMessageAction} className="grid gap-4">
              <Field label="Numero de destino">
                <TextInput name="to" placeholder="+55 11 99999-0000" />
              </Field>
              <Field label="Mensagem">
                <TextArea name="body" defaultValue="Teste do canal WhatsApp da clinica no VetPet." />
              </Field>
              <ConfirmSubmitButton confirmMessage="Enviar esta mensagem de teste agora?" className="rounded-2xl bg-[color:var(--color-primary)] px-4 py-3 text-sm font-semibold text-white">
                Enviar mensagem teste
              </ConfirmSubmitButton>
            </ActionForm>
          </div>
        </Card>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.02fr_0.98fr]">
        <Card>
          <CardHeader
            eyebrow="Ultimos eventos"
            title="Historico do atendimento"
            detail="Cada salvamento, teste, envio e mensagem recebida fica registrado aqui."
          />
          <div className="space-y-3 p-5">
            {workspace.logs.length === 0 ? (
              <EmptyState title="Nenhum evento registrado ainda." detail="Salve a configuracao ou envie uma mensagem teste para iniciar o historico do atendimento." />
            ) : (
              workspace.logs.map((log) => (
                <div key={log.id} className="premium-hover rounded-lg border border-slate-100 bg-slate-50/80 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-900">{log.event}</p>
                      <p className="mt-1 text-sm text-slate-500">{formatDateTime(log.createdAt)}</p>
                    </div>
                    <StatusBadge status={logTone(log.status)} label={log.statusCode ? String(log.statusCode) : log.status === "success" ? "ok" : log.status} />
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        <ConversationsPanel
          conversations={workspace.recentConversations.map((conversation) => ({
            id: conversation.id,
            contact: conversation.customer?.fullName ?? conversation.phone,
            pet: conversation.customer ? "Pet vinculado ao tutor" : "Contato sem pet vinculado",
            preview: conversation.messages[0]?.content ?? "Solicitou atendimento pela central.",
            time: formatDateTime(conversation.updatedAt),
            status: "humano",
            unread: conversation.messages.filter((item) => item.direction === "INBOUND" && item.status !== "READ").length,
            nextAction: "Responder tutor e vincular pet ou atendimento quando necessário."
          }))}
        />
      </section>
    </PageShell>
  );
}
