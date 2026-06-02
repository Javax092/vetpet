import { PetTimelineEventType, UserRole } from "@prisma/client";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, CalendarClock, HeartPulse, PawPrint, Search, ShieldAlert, Stethoscope, WalletCards } from "lucide-react";

import { addPetTimelineNote } from "@/app/actions/pet-timeline";
import { PageShell } from "@/components/app/page-shell";
import { Field, Select, TextArea, TextInput } from "@/components/forms/field";
import { OnboardingForm } from "@/components/onboarding/onboarding-form";
import { PetTimeline } from "@/components/pets/pet-timeline";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { OperationalCard } from "@/components/ui/operational-card";
import { StatusBadge } from "@/components/ui/status-badge";
import { SubmitButton } from "@/components/ui/submit-button";
import { formatCurrencyCents, formatDateOnly } from "@/lib/format";
import { requireRole } from "@/server/auth/guards";
import { requireBusiness, requireUser } from "@/server/auth/session";
import { formatPetTimelineType, getPetTimelineWorkspace } from "@/server/data/pet-timeline";

const filterGroups = [
  { value: "", label: "Todos" },
  { value: "appointments", label: "Consultas" },
  { value: "grooming", label: "Banho/Tosa" },
  { value: "vaccines", label: "Vacinas" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "returns", label: "Retorno" },
  { value: "notes", label: "Observações" }
] as const;

function parseGroup(value?: string) {
  return filterGroups.find((group) => group.value === value)?.value || undefined;
}

function retentionLabel(status?: string) {
  if (!status) return "Sem régua";
  if (status === "ACTIVE") return "Ativo";
  if (status === "ATTENTION") return "Atenção";
  if (status === "INACTIVE") return "Inativo";
  if (status === "LOST") return "Perdido";
  return status;
}

export default async function PetDetailPage({
  params,
  searchParams
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ group?: string; q?: string; sort?: "asc" | "desc" }>;
}) {
  await requireRole(["ADMIN", "ATTENDANT", "PROFESSIONAL"]);
  const [business, user, routeParams, filters] = await Promise.all([
    requireBusiness(),
    requireUser(),
    params,
    searchParams
  ]);
  const workspace = await getPetTimelineWorkspace(
    business.id,
    routeParams.id,
    {
      group: parseGroup(filters.group),
      query: filters.q,
      sort: filters.sort === "asc" ? "asc" : "desc"
    },
    { role: user.role, fullName: user.fullName }
  );
  const pet = workspace.pet;
  const canAddNote = user.role === UserRole.ADMIN || user.role === UserRole.ATTENDANT;

  return (
    <PageShell title={`Histórico de ${pet.name}`} subtitle="Prontuário visual com agenda, retenção, WhatsApp e observações clínicas.">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/pets" className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700">
          <ArrowLeft className="size-4" />
          Voltar para pets
        </Link>
      </div>

      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-[0_18px_48px_rgba(15,23,42,0.06)]">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 gap-4">
            <div className="grid size-16 shrink-0 place-items-center rounded-lg bg-teal-50 text-2xl font-semibold text-teal-700 ring-1 ring-teal-100">
              {pet.name.slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-3xl font-semibold tracking-tight text-slate-950">{pet.name}</h1>
                <StatusBadge status={workspace.alerts.length > 0 ? "warning" : "healthy"} label={workspace.alerts.length > 0 ? "Acompanhar" : "Em dia"} />
              </div>
              <p className="mt-2 text-sm font-medium text-slate-600">
                {pet.species} {pet.breed ? `· ${pet.breed}` : ""} · {pet.ageYears ? `${pet.ageYears} anos` : "idade não informada"}
              </p>
              <p className="mt-1 text-sm text-slate-500">Tutor: {pet.customer.fullName} · {pet.customer.phone || "sem telefone"}</p>
              <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold text-slate-500">
                <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5">Última visita: {workspace.metrics.lastVisit ? formatDateOnly(workspace.metrics.lastVisit.startsAt) : "sem histórico"}</span>
                <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5">Próximo: {workspace.metrics.nextAppointment ? formatDateOnly(workspace.metrics.nextAppointment.startsAt) : "sem agenda"}</span>
              </div>
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            {workspace.alerts.length === 0 ? (
              <div className="rounded-lg border border-emerald-100 bg-emerald-50 p-3 text-sm font-medium text-emerald-700">Sem alertas críticos</div>
            ) : (
              workspace.alerts.map((alert) => (
                <div key={alert} className="flex items-center gap-2 rounded-lg border border-amber-100 bg-amber-50 p-3 text-sm font-medium text-amber-800">
                  <AlertTriangle className="size-4" />
                  {alert}
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <OperationalCard title="Atendimentos" value={String(workspace.metrics.totalAppointments)} detail="Total de agendas válidas" context="Cancelados e faltas excluídos" tone="primary" status={{ label: "Real", tone: "info" }} icon={<Stethoscope className="size-5" />} />
        <OperationalCard title="Última consulta" value={workspace.metrics.lastVisit ? formatDateOnly(workspace.metrics.lastVisit.startsAt) : "Sem histórico"} detail={workspace.metrics.lastVisit?.service.name ?? "Nenhum atendimento anterior"} context="Agenda real" tone="neutral" status={{ label: workspace.metrics.lastVisit ? "Encontrada" : "Sem dado", tone: workspace.metrics.lastVisit ? "healthy" : "warning" }} icon={<HeartPulse className="size-5" />} />
        <OperationalCard title="Dias sem retorno" value={workspace.metrics.daysInactive === null ? "Sem histórico" : String(workspace.metrics.daysInactive)} detail="Desde o último atendimento" context="Regra de retenção" tone="warning" status={{ label: workspace.metrics.daysInactive && workspace.metrics.daysInactive > 60 ? "Atenção" : "OK", tone: workspace.metrics.daysInactive && workspace.metrics.daysInactive > 60 ? "warning" : "healthy" }} icon={<CalendarClock className="size-5" />} />
        <OperationalCard title="Retenção" value={retentionLabel(workspace.metrics.retention?.status)} detail={workspace.metrics.retention ? `Score ${workspace.metrics.retention.score}` : "Sem cálculo"} context="Central de Retorno" tone="success" status={{ label: retentionLabel(workspace.metrics.retention?.status), tone: workspace.metrics.retention?.status === "ACTIVE" ? "healthy" : "warning" }} icon={<ShieldAlert className="size-5" />} />
        <OperationalCard title="Receita estimada" value={formatCurrencyCents(workspace.metrics.totalRevenueCents)} detail="Soma dos atendimentos do pet" context="Base agenda" tone="success" status={{ label: "Estimado", tone: "info" }} icon={<WalletCards className="size-5" />} />
      </section>

      <section className="grid gap-6 xl:grid-cols-[0.78fr_1.22fr]">
        <div className="space-y-6">
          <Card>
            <CardHeader eyebrow="Filtros" title="Refinar timeline" detail="Filtre por grupo, busca e ordenação." />
            <form className="grid gap-4 p-5">
              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-600">Buscar</span>
                <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                  <Search className="size-4 text-slate-400" />
                  <input name="q" defaultValue={filters.q ?? ""} className="w-full bg-transparent py-2 text-sm outline-none" placeholder="vacina, banho, retorno..." />
                </div>
              </label>
              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-600">Tipo</span>
                <select name="group" defaultValue={filters.group ?? ""} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none">
                  {filterGroups.map((group) => <option key={group.value} value={group.value}>{group.label}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-600">Ordenação</span>
                <select name="sort" defaultValue={filters.sort ?? "desc"} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none">
                  <option value="desc">Mais recentes primeiro</option>
                  <option value="asc">Mais antigos primeiro</option>
                </select>
              </label>
              <button className="rounded-lg bg-slate-950 px-4 py-3 text-sm font-semibold text-white">Aplicar filtros</button>
              <Link href={`/pets/${pet.id}`} className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-center text-sm font-semibold text-slate-700">Limpar filtros</Link>
            </form>
          </Card>

          {canAddNote ? (
            <Card>
              <CardHeader eyebrow="Registro manual" title="Adicionar observação" detail="Crie uma nota clínica, foto ou evento complementar no histórico." />
              <div className="p-5">
                <OnboardingForm action={addPetTimelineNote}>
                  <input type="hidden" name="petId" value={pet.id} />
                  <Field label="Título">
                    <TextInput name="title" placeholder="Orientação ao tutor, evolução, foto enviada..." />
                  </Field>
                  <Field label="Tipo">
                    <Select name="type" defaultValue={PetTimelineEventType.NOTE}>
                      {[PetTimelineEventType.NOTE, PetTimelineEventType.PHOTO, PetTimelineEventType.WHATSAPP, PetTimelineEventType.OTHER].map((type) => (
                        <option key={type} value={type}>{formatPetTimelineType(type)}</option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Descrição">
                    <TextArea name="description" placeholder="Detalhes do registro para o prontuário." />
                  </Field>
                  <SubmitButton pendingLabel="Adicionando...">Adicionar observação</SubmitButton>
                </OnboardingForm>
              </div>
            </Card>
          ) : null}
        </div>

        <Card>
          <CardHeader eyebrow="Histórico completo" title="Timeline do pet" detail="Agenda, vacinas, estética, WhatsApp, retenção e observações em ordem cronológica." />
          <div className="p-5">
            {workspace.timeline.length === 0 ? (
              <EmptyState
                title="Nenhum evento encontrado"
                detail="Quando houver agendamentos, retenção ou observações, o histórico aparecerá aqui."
                action={<Link href={`/agenda?prefillCustomerId=${pet.customerId}&prefillPetId=${pet.id}`} className="rounded-lg bg-[color:var(--color-primary)] px-4 py-3 text-sm font-semibold text-white">Criar atendimento</Link>}
              />
            ) : (
              <PetTimeline events={workspace.timeline} />
            )}
          </div>
        </Card>
      </section>

      <Card>
        <CardHeader eyebrow="Contexto clínico" title="Resumo do prontuário" detail="Informações rápidas antes de chamar o tutor ou abrir atendimento." />
        <div className="grid gap-4 p-5 md:grid-cols-3">
          {[
            pet.allergies ? `Alergias: ${pet.allergies}` : "Sem alergias registradas",
            pet.medicalNotes ? `Observações: ${pet.medicalNotes}` : "Sem observações clínicas registradas",
            pet.vaccines ? "Há registro de vacinas no cadastro" : "Vacinas ainda não detalhadas no cadastro"
          ].map((item) => (
            <div key={item} className="rounded-lg border border-slate-100 bg-slate-50 p-4 text-sm leading-6 text-slate-600">
              <PawPrint className="mb-3 size-4 text-[color:var(--color-primary)]" />
              {item}
            </div>
          ))}
        </div>
      </Card>
    </PageShell>
  );
}
