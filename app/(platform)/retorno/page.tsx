import Link from "next/link";
import { CalendarPlus2, MessageCircle, RefreshCcw, Target, TrendingUp, UsersRound, WalletCards } from "lucide-react";

import {
  createReturnCampaignAction,
  recalculateRetentionAction,
  scheduleReturnAction,
  sendReturnWhatsAppAction
} from "@/app/actions/retention";
import { PageShell } from "@/components/app/page-shell";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { OperationalCard } from "@/components/ui/operational-card";
import { SectionHeader } from "@/components/ui/section-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { SubmitButton } from "@/components/ui/submit-button";
import { formatCurrencyCents, formatDateOnly } from "@/lib/format";
import { requireRole } from "@/server/auth/guards";
import { requireBusiness } from "@/server/auth/session";
import { getRetentionDashboard, type RetentionFilters } from "@/server/data/retention";

function parseRange(value?: string): RetentionFilters["range"] {
  if (value === "30" || value === "60" || value === "90" || value === "120") return value;
  return undefined;
}

function retentionTone(status: string) {
  if (status === "ACTIVE") return "healthy" as const;
  if (status === "ATTENTION") return "warning" as const;
  if (status === "INACTIVE") return "offline" as const;
  return "offline" as const;
}

function retentionLabel(status: string) {
  if (status === "ACTIVE") return "Ativo";
  if (status === "ATTENTION") return "Atenção";
  if (status === "INACTIVE") return "Inativo";
  if (status === "LOST") return "Perdido";
  return status;
}

export default async function ReturnCenterPage({
  searchParams
}: {
  searchParams: Promise<{ species?: string; serviceId?: string; professionalId?: string; range?: string }>;
}) {
  await requireRole(["ADMIN", "ATTENDANT"]);
  const business = await requireBusiness();
  const params = await searchParams;
  const dashboard = await getRetentionDashboard(business.id, {
    species: params.species || undefined,
    serviceId: params.serviceId || undefined,
    professionalId: params.professionalId || undefined,
    range: parseRange(params.range)
  });

  const riskyCustomers = dashboard.retentions.filter((item) => item.status !== "ACTIVE");

  return (
    <PageShell title="Central de Retorno Automático" subtitle="Detecte tutores que sumiram, dispare WhatsApp e recupere agenda antes de perder relacionamento.">
      <SectionHeader
        eyebrow="CRM veterinário"
        title="Clientes sem retorno"
        detail="Regra padrão: último atendimento acima de 60 dias entra em inatividade e passa para recuperação ativa."
        action={
          <form action={recalculateRetentionAction}>
            <SubmitButton className="bg-slate-950" pendingLabel="Recalculando...">
              <RefreshCcw className="mr-2 inline size-4" />
              Recalcular agora
            </SubmitButton>
          </form>
        }
      />

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <OperationalCard title="30 dias" value={String(dashboard.buckets.d30)} detail="Primeiro sinal de esfriamento" context="Acompanhar sem pressão" tone="primary" status={{ label: "Monitorar", tone: "info" }} icon={<UsersRound className="size-5" />} />
        <OperationalCard title="60 dias" value={String(dashboard.buckets.d60)} detail="Regra padrão de inatividade" context="Entrar em contato" tone="warning" status={{ label: "Ação", tone: "warning" }} icon={<Target className="size-5" />} />
        <OperationalCard title="90 dias" value={String(dashboard.buckets.d90)} detail="Alto risco de perda" context="Priorizar campanha" tone="neutral" status={{ label: "Risco", tone: "offline" }} icon={<TrendingUp className="size-5" />} />
        <OperationalCard title="120 dias" value={String(dashboard.buckets.d120)} detail="Possível cliente perdido" context="Recuperação ativa" tone="neutral" status={{ label: "Crítico", tone: "offline" }} icon={<MessageCircle className="size-5" />} />
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <OperationalCard title="Clientes recuperados" value={String(dashboard.metrics.recoveredCustomers)} detail="Logs marcados como agendados" context="Campanhas de retorno" tone="success" status={{ label: "Real", tone: "healthy" }} icon={<CalendarPlus2 className="size-5" />} />
        <OperationalCard title="Mensagens enviadas" value={String(dashboard.metrics.messagesSent)} detail="WhatsApp de retorno enviados" context={`${dashboard.metrics.returnRate}% taxa de retorno`} tone="primary" status={{ label: "WhatsApp", tone: "info" }} icon={<MessageCircle className="size-5" />} />
        <OperationalCard title="Receita recuperada" value={formatCurrencyCents(dashboard.metrics.recoveredRevenueCents)} detail="Estimativa por retornos agendados" context="Base R$ 180 por retorno" tone="success" status={{ label: "Estimado", tone: "warning" }} icon={<WalletCards className="size-5" />} />
      </section>

      <Card>
        <CardHeader eyebrow="Filtros" title="Segmentar risco" detail="Filtre por espécie, serviço, profissional e faixa de inatividade." />
        <form className="grid gap-4 p-5 md:grid-cols-5">
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-600">Espécie</span>
            <select name="species" defaultValue={params.species ?? ""} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
              <option value="">Todas</option>
              {dashboard.species.map((species) => <option key={species} value={species}>{species}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-600">Serviço</span>
            <select name="serviceId" defaultValue={params.serviceId ?? ""} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
              <option value="">Todos</option>
              {dashboard.services.map((service) => <option key={service.id} value={service.id}>{service.name}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-600">Profissional</span>
            <select name="professionalId" defaultValue={params.professionalId ?? ""} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
              <option value="">Todos</option>
              {dashboard.professionals.map((professional) => <option key={professional.id} value={professional.id}>{professional.fullName}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-600">Faixa</span>
            <select name="range" defaultValue={params.range ?? ""} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
              <option value="">Todas</option>
              <option value="30">30 a 59 dias</option>
              <option value="60">60 a 89 dias</option>
              <option value="90">90 a 119 dias</option>
              <option value="120">120+ dias</option>
            </select>
          </label>
          <div className="flex items-end gap-2">
            <button className="w-full rounded-lg bg-slate-950 px-4 py-3 text-sm font-semibold text-white">Aplicar</button>
            <Link href="/retorno" className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700">Limpar</Link>
          </div>
        </form>
      </Card>

      <section className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <Card>
          <CardHeader eyebrow="Risco" title="⚠ Clientes em risco" detail="Tutores com pet sem retorno recente, ordenados por maior inatividade." />
          <div className="space-y-3 p-5">
            {riskyCustomers.length === 0 ? (
              <EmptyState title="Nenhum cliente em risco" detail="Quando um pet ultrapassar a régua de retorno, ele aparecerá aqui para contato." />
            ) : (
              riskyCustomers.map((item) => (
                <article key={item.id} className="rounded-lg border border-slate-100 bg-slate-50/80 p-4">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-semibold text-slate-950">{item.customer.fullName}</h3>
                        <StatusBadge status={retentionTone(item.status)} label={retentionLabel(item.status)} />
                        <StatusBadge status={item.score >= 70 ? "healthy" : item.score >= 40 ? "warning" : "offline"} label={`Score ${item.score}`} />
                      </div>
                      <p className="mt-1 text-sm text-slate-600">{item.pet.name} · {item.pet.species}</p>
                      <p className="mt-2 text-sm text-slate-500">
                        Última visita: {item.lastVisitAt ? formatDateOnly(item.lastVisitAt) : "Sem atendimento registrado"} · {item.daysInactive} dias sem retorno
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <form action={sendReturnWhatsAppAction}>
                        <input type="hidden" name="retentionId" value={item.id} />
                        <SubmitButton className="bg-emerald-600" pendingLabel="Enfileirando...">Enviar WhatsApp</SubmitButton>
                      </form>
                      <form action={createReturnCampaignAction}>
                        <input type="hidden" name="retentionId" value={item.id} />
                        <SubmitButton className="bg-slate-950" pendingLabel="Criando...">Criar campanha</SubmitButton>
                      </form>
                      <form action={scheduleReturnAction}>
                        <input type="hidden" name="retentionId" value={item.id} />
                        <input type="hidden" name="customerId" value={item.customerId} />
                        <input type="hidden" name="petId" value={item.petId} />
                        <SubmitButton className="bg-white text-slate-700 ring-1 ring-slate-200" pendingLabel="Abrindo agenda...">Agendar retorno</SubmitButton>
                      </form>
                    </div>
                  </div>
                </article>
              ))
            )}
          </div>
        </Card>

        <Card>
          <CardHeader eyebrow="Logs" title="Campanhas recentes" detail="Quem recebeu, respondeu ou agendou retorno." />
          <div className="space-y-3 p-5">
            {dashboard.logs.length === 0 ? (
              <EmptyState title="Nenhum log de campanha" detail="Envios e agendamentos de retorno aparecerão aqui." />
            ) : (
              dashboard.logs.slice(0, 12).map((log) => (
                <div key={log.id} className="rounded-lg border border-slate-100 bg-white p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-900">{log.customer.fullName}</p>
                      <p className="mt-1 text-sm text-slate-500">{log.pet.name} · {log.status}</p>
                    </div>
                    <StatusBadge status={log.status === "FAILED" ? "offline" : log.status === "QUEUED" ? "warning" : "healthy"} label={log.status} />
                  </div>
                  <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-500">{log.message}</p>
                </div>
              ))
            )}
          </div>
        </Card>
      </section>
    </PageShell>
  );
}
