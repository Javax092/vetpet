import { ProfessionalStatus, ServiceStatus, UserRole } from "@prisma/client";
import Link from "next/link";
import { BriefcaseBusiness, ScissorsLineDashed, Search, Stethoscope } from "lucide-react";

import {
  archiveServiceSubmit,
  disableProfessionalSubmit,
  upsertProfessionalAction,
  upsertServiceAction
} from "@/app/actions/crud";
import { PageShell } from "@/components/app/page-shell";
import { ActionForm } from "@/components/forms/action-form";
import { Field, Select, TextArea, TextInput } from "@/components/forms/field";
import { Card, CardHeader } from "@/components/ui/card";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionHeader } from "@/components/ui/section-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { SubmitButton } from "@/components/ui/submit-button";
import { formatCurrencyCents, formatProfessionalStatus, formatRole, formatServiceStatus } from "@/lib/format";
import { requireRole } from "@/server/auth/guards";
import { requireBusiness } from "@/server/auth/session";
import { getBusinessOptions } from "@/server/data/business";
import { listProfessionals, listServices } from "@/server/data/crud";

function professionalTone(status: ProfessionalStatus) {
  if (status === ProfessionalStatus.ACTIVE) return "healthy" as const;
  if (status === ProfessionalStatus.VACATION) return "warning" as const;
  return "offline" as const;
}

function serviceTone(status: ServiceStatus) {
  if (status === ServiceStatus.ACTIVE) return "healthy" as const;
  if (status === ServiceStatus.PAUSED) return "warning" as const;
  return "offline" as const;
}

export default async function ProfessionalsPage({
  searchParams
}: {
  searchParams: Promise<{ professionalEdit?: string; serviceEdit?: string }>;
}) {
  await requireRole(["ADMIN"]);
  const business = await requireBusiness();
  const [{ professionals: professionalOptions }, professionals, services] = await Promise.all([
    getBusinessOptions(business.id),
    listProfessionals(business.id),
    listServices(business.id)
  ]);
  const params = await searchParams;
  const editingProfessional = professionals.find((item) => item.id === params.professionalEdit);
  const editingService = services.find((item) => item.id === params.serviceEdit);

  return (
    <PageShell title="Profissionais e servicos" subtitle="Capacidade, disponibilidade e catalogo comercial em leitura de operacao.">
      <SectionHeader
        eyebrow="Capacidade operacional"
        title="Equipe e servicos conectados"
        detail="Organize escala, especialidades e oferta sem cair em cadastros frios ou listas sem contexto."
        action={
          <Link href="/servicos" className="rounded-2xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white">
            Gerenciar servicos
          </Link>
        }
      />

      <section className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title={editingProfessional ? "Editar profissional" : "Adicionar profissional"} detail="Veterinarios, atendentes e operacao estetica em cadastro unico." />
          <div className="p-5">
            <ActionForm action={upsertProfessionalAction} className="grid gap-4 md:grid-cols-2">
              <input type="hidden" name="id" value={editingProfessional?.id ?? ""} />
              <Field label="Nome"><TextInput name="fullName" defaultValue={editingProfessional?.fullName} /></Field>
              <Field label="Funcao">
                <Select name="role" defaultValue={editingProfessional?.role ?? UserRole.PROFESSIONAL}>
                  {Object.values(UserRole).map((role) => <option key={role} value={role}>{formatRole(role)}</option>)}
                </Select>
              </Field>
              <Field label="Especialidade"><TextInput name="specialty" defaultValue={editingProfessional?.specialty ?? ""} /></Field>
              <Field label="Situacao">
                <Select name="status" defaultValue={editingProfessional?.status ?? ProfessionalStatus.ACTIVE}>
                  {Object.values(ProfessionalStatus).map((status) => <option key={status} value={status}>{formatProfessionalStatus(status)}</option>)}
                </Select>
              </Field>
              <Field label="Disponibilidade"><TextInput name="availability" placeholder="08:00-18:00" defaultValue={editingProfessional?.availability ? JSON.stringify(editingProfessional.availability) : ""} /></Field>
              <Field label="Agenda"><TextInput name="schedule" placeholder='{"seg":"08-18"}' defaultValue={editingProfessional?.schedule ? JSON.stringify(editingProfessional.schedule) : ""} /></Field>
              <SubmitButton className="md:col-span-2" pendingLabel="Salvando profissional...">Salvar profissional</SubmitButton>
            </ActionForm>
          </div>
        </Card>
        <Card>
          <CardHeader title={editingService ? "Editar servico" : "Adicionar servico"} detail="Duracao, preco e profissional responsavel com foco na venda e execucao." />
          <div className="p-5">
            <ActionForm action={upsertServiceAction} className="grid gap-4 md:grid-cols-2">
              <input type="hidden" name="id" value={editingService?.id ?? ""} />
              <Field label="Servico"><TextInput name="name" defaultValue={editingService?.name} /></Field>
              <Field label="Categoria"><TextInput name="category" defaultValue={editingService?.category ?? ""} /></Field>
              <Field label="Profissional">
                <Select name="professionalId" defaultValue={editingService?.professionalId ?? ""}>
                  <option value="">Sem responsavel fixo</option>
                  {professionalOptions.map((professional) => <option key={professional.id} value={professional.id}>{professional.fullName}</option>)}
                </Select>
              </Field>
              <Field label="Duracao (min)"><TextInput name="durationMinutes" type="number" min="10" defaultValue={editingService?.durationMinutes ?? ""} /></Field>
              <Field label="Preco (R$)"><TextInput name="priceCents" defaultValue={editingService ? (editingService.priceCents / 100).toFixed(2).replace(".", ",") : ""} /></Field>
              <Field label="Situacao">
                <Select name="status" defaultValue={editingService?.status ?? ServiceStatus.ACTIVE}>
                  {[ServiceStatus.ACTIVE, ServiceStatus.PAUSED].map((status) => <option key={status} value={status}>{formatServiceStatus(status)}</option>)}
                </Select>
              </Field>
              <Field label="Descricao" className="md:col-span-2"><TextArea name="description" defaultValue={editingService?.description ?? ""} /></Field>
              <SubmitButton className="md:col-span-2 bg-slate-950" pendingLabel="Salvando servico...">Salvar servico</SubmitButton>
            </ActionForm>
          </div>
        </Card>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.08fr_0.92fr]">
        <Card>
          <CardHeader
            eyebrow="Equipe"
            title="Profissionais em operacao"
            detail="Disponibilidade, servicos vinculados e carga recente por profissional."
            action={
              <div className="hidden items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-500 md:flex">
                <Search className="size-4" />
                Busca na equipe
              </div>
            }
          />
          <div className="space-y-4 p-6">
            {professionals.length === 0 ? (
              <EmptyState title="Nenhum profissional cadastrado" detail="Cadastre a equipe para destravar disponibilidade, agenda e servicos vinculados." />
            ) : (
              professionals.map((professional) => (
                <article key={professional.id} className="rounded-[26px] border border-slate-100 bg-slate-50/70 p-5 transition hover:border-slate-200 hover:bg-white">
                  <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-semibold text-slate-950">{professional.fullName}</h3>
                        <StatusBadge status={professionalTone(professional.status)} label={formatProfessionalStatus(professional.status)} />
                      </div>
                      <p className="text-sm text-slate-500">{formatRole(professional.role)} · {professional.specialty ?? "Operacao geral"}</p>
                      <div className="grid gap-3 md:grid-cols-3">
                        <div className="rounded-[20px] border border-slate-100 bg-white/85 p-4">
                          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Disponibilidade</p>
                          <p className="mt-2 text-sm font-semibold text-slate-900">{professional.availability ? "Configurada" : "Nao configurada"}</p>
                          <p className="mt-1 text-sm text-slate-500">{professional.availability ? JSON.stringify(professional.availability) : "Defina a janela de atendimento"}</p>
                        </div>
                        <div className="rounded-[20px] border border-slate-100 bg-white/85 p-4">
                          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Servicos vinculados</p>
                          <p className="mt-2 text-sm font-semibold text-slate-900">{professional.services.length}</p>
                          <p className="mt-1 text-sm text-slate-500">{professional.services.slice(0, 2).map((service) => service.name).join(" · ") || "Nenhum servico ativo"}</p>
                        </div>
                        <div className="rounded-[20px] border border-slate-100 bg-white/85 p-4">
                          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Carga recente</p>
                          <p className="mt-2 text-sm font-semibold text-slate-900">{professional._count.appointments} atendimentos</p>
                          <p className="mt-1 text-sm text-slate-500">{professional.appointments[0] ? `${professional.appointments[0].pet.name} em ${professional.appointments[0].startsAt.toLocaleDateString("pt-BR")}` : "Sem atendimento recente"}</p>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/profissionais?professionalEdit=${professional.id}`} className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700">
                        Editar
                      </Link>
                      <Link href="/agenda" className="rounded-2xl bg-[color:var(--color-primary)] px-4 py-3 text-sm font-semibold text-white">
                        Ver agenda
                      </Link>
                      <form action={disableProfessionalSubmit}>
                        <input type="hidden" name="id" value={professional.id} />
                        <ConfirmSubmitButton confirmMessage={`Desativar ${professional.fullName}?`} className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
                          Desativar
                        </ConfirmSubmitButton>
                      </form>
                    </div>
                  </div>
                </article>
              ))
            )}
          </div>
        </Card>

        <Card>
          <CardHeader eyebrow="Catalogo" title="Servicos prontos para venda" detail="Duracao e preco destacados para a equipe vender e encaixar com seguranca." />
          <div className="space-y-4 p-6">
            {services.length === 0 ? (
              <EmptyState title="Nenhum servico cadastrado" detail="Monte o catalogo para precificar, estimar duracao e vincular profissionais." />
            ) : (
              services.map((service) => (
                <article key={service.id} className="rounded-[26px] border border-slate-100 bg-slate-50/70 p-5 transition hover:border-slate-200 hover:bg-white">
                  <div className="flex flex-col gap-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-lg font-semibold text-slate-950">{service.name}</h3>
                          <StatusBadge status={serviceTone(service.status)} label={formatServiceStatus(service.status)} />
                        </div>
                        <p className="mt-1 text-sm text-slate-500">{service.category} · {service.professional?.fullName ?? "Equipe geral"}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-semibold tracking-tight text-slate-950">{formatCurrencyCents(service.priceCents)}</p>
                        <p className="text-sm text-slate-500">{service.durationMinutes} min</p>
                      </div>
                    </div>
                    <div className="rounded-[20px] border border-slate-100 bg-white/85 p-4 text-sm text-slate-500">
                      {service.description || "Sem descricao operacional registrada."}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/profissionais?serviceEdit=${service.id}`} className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700">
                        Editar
                      </Link>
                      <Link href="/agenda" className="rounded-2xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white">
                        Usar na agenda
                      </Link>
                      <form action={archiveServiceSubmit}>
                        <input type="hidden" name="id" value={service.id} />
                        <ConfirmSubmitButton confirmMessage={`Arquivar o servico ${service.name}?`} className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
                          Arquivar
                        </ConfirmSubmitButton>
                      </form>
                    </div>
                  </div>
                </article>
              ))
            )}
          </div>
        </Card>
      </section>

      <Card>
        <CardHeader eyebrow="Direcao de UX" title="Catalogo operacional" detail="Profissional e servico precisam parecer ferramentas de trabalho, nao tabelas administrativas." />
        <div className="grid gap-4 p-5 md:grid-cols-3">
          {[
            "Disponibilidade e carga aparecem junto do profissional para escalar melhor.",
            "Preco e duracao ficam evidentes no card do servico para facilitar venda e encaixe.",
            "Acoes rapidas evitam voltar a telas de cadastro para operar o dia."
          ].map((item) => (
            <div key={item} className="rounded-[22px] border border-slate-100 bg-slate-50/75 p-4 text-sm text-slate-600">
              {item}
            </div>
          ))}
        </div>
      </Card>
    </PageShell>
  );
}
