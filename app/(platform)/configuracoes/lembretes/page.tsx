import { BellRing, CheckCheck, Clock3, MessageCircleWarning } from "lucide-react";

import { saveReminderSettingsAction } from "@/app/actions/crud";
import { PageShell } from "@/components/app/page-shell";
import { ActionForm } from "@/components/forms/action-form";
import { Field, TextArea, TextInput } from "@/components/forms/field";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { HealthStatusCard } from "@/components/ui/health-status-card";
import { OperationalCard } from "@/components/ui/operational-card";
import { SectionHeader } from "@/components/ui/section-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { SubmitButton } from "@/components/ui/submit-button";
import { formatDateTime } from "@/lib/format";
import { requireRole } from "@/server/auth/guards";
import { requireBusiness } from "@/server/auth/session";
import { getReminderWorkspace } from "@/server/data/reminders";

function reminderTone(status: string) {
  if (status === "SENT") return "healthy" as const;
  if (status === "FAILED") return "offline" as const;
  if (status === "SKIPPED" || status === "DISABLED") return "warning" as const;
  return "info" as const;
}

function reminderLabel(status: string) {
  if (status === "SCHEDULED") return "Programado";
  if (status === "PENDING") return "Pendente";
  if (status === "SENT") return "Enviado";
  if (status === "FAILED") return "Erro";
  if (status === "SKIPPED") return "Ignorado";
  if (status === "DISABLED") return "Desativado";
  return status;
}

export default async function ReminderSettingsPage() {
  await requireRole(["ADMIN"]);
  const business = await requireBusiness();
  const workspace = await getReminderWorkspace(business.id);

  return (
    <PageShell title="Lembretes automáticos" subtitle="Automatize confirmação de agenda pelo WhatsApp com estado claro, templates e histórico por clínica.">
      <SectionHeader
        eyebrow="Retencao"
        title="Lembretes premium sem IA autonoma"
        detail="O VetPet agenda lembretes de 24h e 2h, evita disparos duplicados e mantém a interface funcionando quando automações estiverem pausadas."
      />

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <OperationalCard
          title="Automacao"
          value={workspace.status.label}
          detail="Estado geral da clinica"
          context={workspace.status.helper}
          tone="primary"
          status={{ label: workspace.status.label, tone: workspace.status.tone }}
          icon={<BellRing className="size-5" />}
        />
        <OperationalCard
          title="Checklist"
          value={`${workspace.checklist.filter((item) => item.done).length}/4`}
          detail="Prontidao do fluxo"
          context="Canal, templates e automação"
          tone="success"
          status={{ label: workspace.checklist.every((item) => item.done) ? "Pronto" : "Em andamento", tone: workspace.checklist.every((item) => item.done) ? "healthy" : "warning" }}
          icon={<CheckCheck className="size-5" />}
        />
        <OperationalCard
          title="Pendentes"
          value={String(workspace.stats.pending)}
          detail="Registros aguardando processamento"
          context="Permanece visível mesmo com recursos automáticos indisponíveis"
          tone="warning"
          status={{ label: workspace.stats.pending > 0 ? "Monitorar" : "Sob controle", tone: workspace.stats.pending > 0 ? "warning" : "healthy" }}
          icon={<Clock3 className="size-5" />}
        />
        <OperationalCard
          title="Falhas recentes"
          value={String(workspace.stats.failed)}
          detail="Erros ou bloqueios"
          context="Use os detalhes abaixo para corrigir telefone, canal ou janela"
          tone="neutral"
          status={{ label: workspace.stats.failed > 0 ? "Atencao" : "Sem erro", tone: workspace.stats.failed > 0 ? "offline" : "healthy" }}
          icon={<MessageCircleWarning className="size-5" />}
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[0.96fr_1.04fr]">
        <Card>
          <CardHeader
            eyebrow="Checklist"
            title="Prontidao operacional"
            detail="A clínica vê o que falta para transformar a agenda em lembretes reais."
          />
          <div className="grid gap-4 p-5">
            {workspace.checklist.map((item) => (
              <HealthStatusCard
                key={item.label}
                label={item.label}
                value={item.done ? "Ok" : "Pendente"}
                helper={item.helper}
                status={{ label: item.done ? "Ok" : "Pendente", tone: item.done ? "healthy" : "warning" }}
              />
            ))}
            <HealthStatusCard
              label="Motor de lembretes"
              value={workspace.workerStatus.label}
              helper={workspace.workerStatus.helper}
              status={{ label: workspace.workerStatus.label, tone: workspace.workerStatus.tone }}
            />
          </div>
        </Card>

        <Card>
          <CardHeader
            eyebrow="Configuracao"
            title="Janela e templates por clinica"
            detail="Os textos aceitam tokens dinâmicos e a tela continua disponível quando automações estiverem pausadas."
          />
          <div className="p-5">
            <ActionForm action={saveReminderSettingsAction} className="grid gap-4 md:grid-cols-2">
              <label className="flex items-start gap-3 rounded-[24px] border border-slate-200 bg-slate-50 px-4 py-4 md:col-span-2">
                <input type="checkbox" name="automationEnabled" defaultChecked={workspace.settings.automationEnabled} className="mt-1 size-4 rounded border-slate-300 text-[color:var(--color-primary)]" />
                <div>
                  <p className="font-semibold text-slate-900">Automacao ativa</p>
                  <p className="text-sm text-slate-500">Quando ligada, novos agendamentos ou reagendamentos passam a reprogramar lembretes automaticamente.</p>
                </div>
              </label>
              <label className="flex items-start gap-3 rounded-[24px] border border-slate-200 bg-slate-50 px-4 py-4">
                <input type="checkbox" name="reminder24hEnabled" defaultChecked={workspace.settings.reminder24hEnabled} className="mt-1 size-4 rounded border-slate-300 text-[color:var(--color-primary)]" />
                <div>
                  <p className="font-semibold text-slate-900">Lembrete 24h</p>
                  <p className="text-sm text-slate-500">Ideal para reduzir faltas com antecedencia suficiente para remarcar.</p>
                </div>
              </label>
              <label className="flex items-start gap-3 rounded-[24px] border border-slate-200 bg-slate-50 px-4 py-4">
                <input type="checkbox" name="reminder2hEnabled" defaultChecked={workspace.settings.reminder2hEnabled} className="mt-1 size-4 rounded border-slate-300 text-[color:var(--color-primary)]" />
                <div>
                  <p className="font-semibold text-slate-900">Lembrete 2h</p>
                  <p className="text-sm text-slate-500">Serve como ultima confirmacao antes do atendimento.</p>
                </div>
              </label>
              <Field label="Horario minimo para envio">
                <TextInput name="minimumSendTime" type="time" defaultValue={workspace.settings.minimumSendTime} />
              </Field>
              <div className="rounded-[24px] border border-slate-100 bg-slate-50/80 p-4">
                <p className="text-sm font-medium text-slate-500">Status da automacao</p>
                <div className="mt-3 flex items-center gap-3">
                  <StatusBadge status={workspace.status.tone} label={workspace.status.label} />
                  <StatusBadge status={workspace.workerStatus.tone} label={workspace.workerStatus.label} />
                </div>
              </div>
              <Field label="Template 24h" className="md:col-span-2">
                <TextArea name="template24h" defaultValue={workspace.settings.template24h} />
              </Field>
              <Field label="Template 2h" className="md:col-span-2">
                <TextArea name="template2h" defaultValue={workspace.settings.template2h} />
              </Field>
              <div className="rounded-[24px] border border-dashed border-slate-200 bg-white p-4 text-sm text-slate-500 md:col-span-2">
                Tokens disponiveis: {`{{tutor_nome}}`} {`{{pet_nome}}`} {`{{servico}}`} {`{{data}}`} {`{{hora}}`} {`{{clinica_nome}}`}
              </div>
              <SubmitButton className="md:col-span-2" pendingLabel="Salvando lembretes...">Salvar configuracao de lembretes</SubmitButton>
            </ActionForm>
          </div>
        </Card>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <Card>
          <CardHeader
            eyebrow="Preview"
            title="Preveja a mensagem antes de ativar"
            detail="Os cards abaixo usam dados ficticios para a equipe revisar tom, tokens e clareza do lembrete."
          />
          <div className="grid gap-4 p-5 md:grid-cols-2">
            <div className="rounded-[24px] border border-slate-100 bg-[linear-gradient(180deg,#f8fbff_0%,#ffffff_100%)] p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="font-semibold text-slate-900">Preview 24h</p>
                <StatusBadge status="info" label="Template" />
              </div>
              <p className="mt-3 text-sm leading-6 text-slate-600">{workspace.preview.message24h}</p>
            </div>
            <div className="rounded-[24px] border border-slate-100 bg-[linear-gradient(180deg,#fefce8_0%,#ffffff_100%)] p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="font-semibold text-slate-900">Preview 2h</p>
                <StatusBadge status="info" label="Template" />
              </div>
              <p className="mt-3 text-sm leading-6 text-slate-600">{workspace.preview.message2h}</p>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader
            eyebrow="Saude"
            title="Leitura de infraestrutura"
            detail="Mostra quando a clinica esta pronta para automacao completa e quando o VetPet precisa apenas registrar pendencia."
          />
          <div className="grid gap-4 p-5">
            <HealthStatusCard
              label="Canal da clinica"
              value={workspace.business.whatsappPhone ?? "Pendente"}
              helper="Sem canal conectado o VetPet nao envia lembretes, apenas registra o bloqueio."
              status={{ label: workspace.business.whatsappPhone ? "Canal salvo" : "Pendente", tone: workspace.business.whatsappPhone ? "healthy" : "warning" }}
            />
            <HealthStatusCard
              label="Motor de lembretes"
              value={workspace.workerStatus.label}
              helper={workspace.workerStatus.helper}
              status={{ label: workspace.workerStatus.label, tone: workspace.workerStatus.tone }}
            />
          </div>
        </Card>
      </section>

      <section className="grid gap-6 xl:grid-cols-3">
        <Card>
          <CardHeader eyebrow="Pendentes" title="Lembretes pendentes" detail="Exibe agendamentos criados, reprogramados ou aguardando envio." />
          <div className="space-y-3 p-5">
            {workspace.pendingReminders.length === 0 ? (
              <EmptyState title="Sem lembretes pendentes" detail="Crie ou reagende um agendamento para alimentar esta lista." />
            ) : (
              workspace.pendingReminders.map((reminder) => (
                <div key={reminder.id} className="rounded-[24px] border border-slate-100 bg-slate-50/80 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-900">{reminder.appointment?.pet.name ?? "Pet removido"} · {reminder.type}</p>
                      <p className="mt-1 text-sm text-slate-500">{formatDateTime(reminder.scheduledFor)}</p>
                      <p className="mt-2 text-sm text-slate-500">{reminder.errorMessage ?? "Aguardando disparo automatico."}</p>
                    </div>
                    <StatusBadge status={reminderTone(reminder.status)} label={reminderLabel(reminder.status)} />
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card>
          <CardHeader eyebrow="Historico" title="Ultimos lembretes enviados" detail="Validacao rapida de disparos que chegaram a sair pelo canal." />
          <div className="space-y-3 p-5">
            {workspace.recentSentReminders.length === 0 ? (
              <EmptyState title="Nenhum envio ainda" detail="Depois do primeiro disparo bem-sucedido, o historico aparece aqui." />
            ) : (
              workspace.recentSentReminders.map((reminder) => (
                <div key={reminder.id} className="rounded-[24px] border border-slate-100 bg-slate-50/80 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-900">{reminder.appointment?.customer.fullName ?? "Tutor removido"} · {reminder.type}</p>
                      <p className="mt-1 text-sm text-slate-500">Enviado {reminder.sentAt ? formatDateTime(reminder.sentAt) : formatDateTime(reminder.scheduledFor)}</p>
                    </div>
                    <StatusBadge status="healthy" label="Enviado" />
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card>
          <CardHeader eyebrow="Erros" title="Falhas e bloqueios recentes" detail="Ajuda a descobrir telefone ausente, janela perdida ou canal sem conexao." />
          <div className="space-y-3 p-5">
            {workspace.recentErrors.length === 0 ? (
              <EmptyState title="Sem erros recentes" detail="Quando algo bloquear o disparo, o motivo amigavel aparece aqui." />
            ) : (
              workspace.recentErrors.map((reminder) => (
                <div key={reminder.id} className="rounded-[24px] border border-slate-100 bg-slate-50/80 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-900">{reminder.appointment?.pet.name ?? "Pet removido"} · {reminder.type}</p>
                      <p className="mt-1 text-sm text-slate-500">{reminder.errorMessage ?? "Falha sem detalhe adicional."}</p>
                    </div>
                    <StatusBadge status={reminderTone(reminder.status)} label={reminderLabel(reminder.status)} />
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </section>

      <section className="grid gap-6 xl:grid-cols-[0.94fr_1.06fr]">
        <Card>
          <CardHeader eyebrow="Telemetria" title="Eventos recentes da automacao" detail="Cada reprogramacao, pendencia, envio ou erro entra na trilha de WhatsApp logs." />
          <div className="space-y-3 p-5">
            {workspace.logs.length === 0 ? (
              <EmptyState title="Nenhum log ainda" detail="Salve a configuracao ou gere um agendamento para iniciar a trilha." />
            ) : (
              workspace.logs.map((log) => (
                <div key={log.id} className="rounded-[24px] border border-slate-100 bg-slate-50/80 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-900">{log.event}</p>
                      <p className="mt-1 text-sm text-slate-500">{formatDateTime(log.createdAt)}</p>
                    </div>
                    <StatusBadge status={(log.statusCode ?? 200) >= 400 ? "offline" : (log.statusCode ?? 200) >= 202 ? "warning" : "healthy"} label={String(log.statusCode ?? 200)} />
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card>
          <CardHeader eyebrow="Resumo" title="Como o motor trabalha" detail="Fluxo visual para a equipe entender o que sera automatizado antes de ligar IA assistente." />
          <div className="grid gap-4 p-5 md:grid-cols-3">
            <HealthStatusCard
              label="1. Agenda"
              value="Agendamento salvo"
              helper="Ao criar ou reagendar, o VetPet recalcula lembretes de 24h e 2h sem duplicar."
              status={{ label: "Ativo", tone: "healthy" }}
            />
            <HealthStatusCard
              label="2. Automação"
              value={workspace.workerStatus.label}
              helper="Quando o motor está ativo, o lembrete é programado. Quando está pausado, fica pendente sem quebrar a interface."
              status={{ label: workspace.workerStatus.label, tone: workspace.workerStatus.tone }}
            />
            <HealthStatusCard
              label="3. WhatsApp"
              value="Envio validado"
              helper="No disparo, o sistema revalida telefone, status do atendimento e conexao do canal."
              status={{ label: "Seguro", tone: "info" }}
            />
          </div>
        </Card>
      </section>
    </PageShell>
  );
}
