import { ServiceStatus } from "@prisma/client";
import Link from "next/link";
import { CircleDollarSign, Clock3, Layers3, Sparkles, Stethoscope, Tag } from "lucide-react";

import {
  archiveServiceSubmit,
  toggleServiceStatusSubmit,
  upsertServiceAction
} from "@/app/actions/crud";
import { PageShell } from "@/components/app/page-shell";
import { ActionForm } from "@/components/forms/action-form";
import { Field, Select, TextArea, TextInput } from "@/components/forms/field";
import { Card, CardHeader } from "@/components/ui/card";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { EmptyState } from "@/components/ui/empty-state";
import { OperationalCard } from "@/components/ui/operational-card";
import { SectionHeader } from "@/components/ui/section-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { SubmitButton } from "@/components/ui/submit-button";
import { formatCurrencyCents, formatServiceStatus } from "@/lib/format";
import { requireRole } from "@/server/auth/guards";
import { requireBusiness } from "@/server/auth/session";
import { getBusinessOptions } from "@/server/data/business";
import { listServices } from "@/server/data/crud";

function serviceTone(status: ServiceStatus) {
  if (status === ServiceStatus.ACTIVE) return "healthy" as const;
  if (status === ServiceStatus.PAUSED) return "warning" as const;
  return "offline" as const;
}

function formatPriceInput(priceCents?: number) {
  if (priceCents === undefined) return "";
  return (priceCents / 100).toFixed(2).replace(".", ",");
}

export default async function ServicesPage({
  searchParams
}: {
  searchParams: Promise<{ serviceEdit?: string }>;
}) {
  await requireRole(["ADMIN"]);
  const business = await requireBusiness();
  const [{ professionals }, services, params] = await Promise.all([
    getBusinessOptions(business.id),
    listServices(business.id),
    searchParams
  ]);
  const editingService = services.find((service) => service.id === params.serviceEdit);
  const activeServices = services.filter((service) => service.status === ServiceStatus.ACTIVE);
  const inactiveServices = services.filter((service) => service.status === ServiceStatus.PAUSED);
  const averageDuration = services.length === 0 ? 0 : Math.round(services.reduce((sum, service) => sum + service.durationMinutes, 0) / services.length);
  const averagePrice = services.length === 0 ? 0 : Math.round(services.reduce((sum, service) => sum + service.priceCents, 0) / services.length);

  return (
    <PageShell title="Servicos" subtitle="Catalogo comercial da clinica com precificacao, duracao, responsavel e status operacionais.">
      <SectionHeader
        eyebrow="Admin de servicos"
        title="Oferta da clinica pronta para vender e operar"
        detail="Cadastre, ajuste e retire servicos do catalogo sem expor dados de outro business nem depender de tabelas administrativas frias."
        action={
          <Link href={editingService ? "/servicos#service-form" : "#service-form"} className="rounded-2xl bg-[color:var(--color-primary)] px-4 py-3 text-sm font-semibold text-white">
            Novo servico
          </Link>
        }
      />

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <OperationalCard
          title="Catalogo ativo"
          value={String(activeServices.length)}
          detail="Servicos disponiveis para agenda e venda"
          context={inactiveServices.length > 0 ? `${inactiveServices.length} servicos em pausa` : "Nenhum servico pausado"}
          tone="primary"
          status={{ label: activeServices.length > 0 ? "Ao vivo" : "Montando", tone: activeServices.length > 0 ? "healthy" : "warning" }}
          icon={<Sparkles className="size-5" />}
        />
        <OperationalCard
          title="Ticket medio"
          value={formatCurrencyCents(averagePrice)}
          detail="Preco medio do catalogo atual"
          context="Use para calibrar venda, margem e encaixe"
          tone="success"
          status={{ label: services.length > 0 ? "Calculado" : "Sem base", tone: services.length > 0 ? "healthy" : "warning" }}
          icon={<CircleDollarSign className="size-5" />}
        />
        <OperationalCard
          title="Duracao media"
          value={`${averageDuration} min`}
          detail="Tempo medio por servico"
          context="Ajuda a prever capacidade da agenda"
          tone="warning"
          status={{ label: services.length > 0 ? "Operacional" : "Sem base", tone: services.length > 0 ? "warning" : "offline" }}
          icon={<Clock3 className="size-5" />}
        />
        <OperationalCard
          title="Categorias"
          value={String(new Set(services.map((service) => service.category)).size)}
          detail="Frentes comerciais ativas no catalogo"
          context="Clinica, estetica, vacinas e especialidades"
          tone="neutral"
          status={{ label: "Organizado", tone: "info" }}
          icon={<Layers3 className="size-5" />}
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[0.88fr_1.12fr]">
        <Card id="service-form">
          <CardHeader
            eyebrow={editingService ? "Edicao" : "Novo item"}
            title={editingService ? "Editar servico" : "Novo servico"}
            detail="Preco, categoria, duracao e responsavel ficam persistidos no PostgreSQL para o business atual."
            action={
              editingService ? (
                <Link href="/servicos" className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700">
                  Limpar edicao
                </Link>
              ) : null
            }
          />
          <div className="p-5">
            <ActionForm action={upsertServiceAction} className="grid gap-4 md:grid-cols-2">
              <input type="hidden" name="id" value={editingService?.id ?? ""} />
              <Field label="Nome do servico">
                <TextInput name="name" defaultValue={editingService?.name ?? ""} placeholder="Consulta, banho premium, retorno..." />
              </Field>
              <Field label="Categoria">
                <TextInput name="category" defaultValue={editingService?.category ?? ""} placeholder="Clinica, Estetica, Preventivo..." />
              </Field>
              <Field label="Duracao (min)">
                <TextInput name="durationMinutes" type="number" min="10" max="480" defaultValue={editingService?.durationMinutes ?? ""} />
              </Field>
              <Field label="Preco (R$)">
                <TextInput name="priceCents" inputMode="decimal" defaultValue={formatPriceInput(editingService?.priceCents)} placeholder="149,90" />
              </Field>
              <Field label="Profissional responsavel">
                <Select name="professionalId" defaultValue={editingService?.professionalId ?? ""}>
                  <option value="">Sem vinculo fixo</option>
                  {professionals.map((professional) => (
                    <option key={professional.id} value={professional.id}>
                      {professional.fullName}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Status">
                <Select name="status" defaultValue={editingService?.status === ServiceStatus.PAUSED ? ServiceStatus.PAUSED : ServiceStatus.ACTIVE}>
                  <option value={ServiceStatus.ACTIVE}>Ativo</option>
                  <option value={ServiceStatus.PAUSED}>Inativo</option>
                </Select>
              </Field>
              <Field label="Descricao" className="md:col-span-2">
                <TextArea
                  name="description"
                  defaultValue={editingService?.description ?? ""}
                  placeholder="Explique o que esta incluso, quando vender e quais observacoes a equipe precisa ver."
                />
              </Field>
              <SubmitButton className="md:col-span-2 bg-slate-950" pendingLabel={editingService ? "Atualizando servico..." : "Criando servico..."}>
                {editingService ? "Salvar alteracoes" : "Salvar servico"}
              </SubmitButton>
            </ActionForm>
          </div>
        </Card>

        <Card>
          <CardHeader
            eyebrow="Catalogo"
            title="Servicos da clinica"
            detail="Cada card mostra o que importa para comercial, recepcao e agenda no mesmo contexto."
          />
          <div className="grid gap-4 p-5 md:grid-cols-2">
            {services.length === 0 ? (
              <div className="md:col-span-2">
                <EmptyState title="Nenhum servico cadastrado" detail="Crie o primeiro servico para liberar agenda, precificacao e operacao comercial." />
              </div>
            ) : (
              services.map((service) => (
                <article key={service.id} className="premium-hover rounded-lg border border-slate-100 bg-[radial-gradient(circle_at_top,_rgba(20,184,166,0.08),_transparent_55%),linear-gradient(180deg,rgba(255,255,255,0.98),rgba(248,250,252,0.98))] p-5 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-semibold text-slate-950">{service.name}</h3>
                        <StatusBadge status={serviceTone(service.status)} label={formatServiceStatus(service.status)} />
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
                        <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/90 px-3 py-1">
                          <Tag className="size-3.5" />
                          {service.category}
                        </span>
                        <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/90 px-3 py-1">
                          <Clock3 className="size-3.5" />
                          {service.durationMinutes} min
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-semibold tracking-tight text-slate-950">{formatCurrencyCents(service.priceCents)}</p>
                      <p className="text-sm text-slate-500">{service._count.appointments} atendimentos vinculados</p>
                    </div>
                  </div>

                  <div className="mt-4 grid gap-3">
                    <div className="rounded-lg border border-slate-100 bg-white/90 p-4">
                      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Profissional vinculado</p>
                      <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-slate-900">
                        <Stethoscope className="size-4 text-[color:var(--color-primary)]" />
                        {service.professional?.fullName ?? "Equipe geral"}
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-100 bg-white/90 p-4 text-sm text-slate-600">
                      {service.description || "Sem descricao operacional. Use este campo para orientar venda e execucao."}
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-2">
                    <Link href={`/servicos?serviceEdit=${service.id}#service-form`} className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700">
                      Editar
                    </Link>
                    <form action={toggleServiceStatusSubmit}>
                      <input type="hidden" name="id" value={service.id} />
                      <input type="hidden" name="currentStatus" value={service.status} />
                      <SubmitButton
                        className={service.status === ServiceStatus.ACTIVE ? "bg-amber-500" : "bg-emerald-600"}
                        pendingLabel={service.status === ServiceStatus.ACTIVE ? "Desativando..." : "Ativando..."}
                      >
                        {service.status === ServiceStatus.ACTIVE ? "Desativar" : "Ativar"}
                      </SubmitButton>
                    </form>
                    <form action={archiveServiceSubmit}>
                      <input type="hidden" name="id" value={service.id} />
                      <ConfirmSubmitButton confirmMessage={`Excluir o servico ${service.name} do catalogo?`} className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
                        Excluir
                      </ConfirmSubmitButton>
                    </form>
                  </div>
                </article>
              ))
            )}
          </div>
        </Card>
      </section>
    </PageShell>
  );
}
