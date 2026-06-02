import { ProfessionalStatus } from "@prisma/client";
import Link from "next/link";
import { HeartPulse, Search } from "lucide-react";

import { deletePetSubmit, upsertPetAction } from "@/app/actions/crud";
import { PageShell } from "@/components/app/page-shell";
import { ActionForm } from "@/components/forms/action-form";
import { Field, Select, TextArea, TextInput } from "@/components/forms/field";
import { TutorPetAppointmentFlow } from "@/components/forms/tutor-pet-appointment-flow";
import { Card, CardHeader } from "@/components/ui/card";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionHeader } from "@/components/ui/section-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { SubmitButton } from "@/components/ui/submit-button";
import { formatDateOnly } from "@/lib/format";
import { requireRole } from "@/server/auth/guards";
import { requireBusiness } from "@/server/auth/session";
import { getBusinessOptions } from "@/server/data/business";
import { listPets } from "@/server/data/crud";

export default async function PetsPage({
  searchParams
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  await requireRole(["ADMIN", "ATTENDANT"]);
  const business = await requireBusiness();
  const [options, pets] = await Promise.all([
    getBusinessOptions(business.id),
    listPets(business.id)
  ]);
  const { customers, professionals, services } = options;
  const params = await searchParams;
  const editingPet = pets.find((item) => item.id === params.edit);
  const activeProfessionals = professionals.filter((professional) => professional.status === ProfessionalStatus.ACTIVE);

  return (
    <PageShell title="Base de pets" subtitle="Prontuario operacional leve com tutor responsavel, risco clinico e proximo passo visivel.">
      <SectionHeader
        eyebrow="Prontuario operacional"
        title={pets.length > 0 ? `${pets.length} pets com leitura pronta para atendimento` : "Monte a base de pets da clinica"}
        detail="Tutor, vacinação, histórico e retorno em uma leitura clínica compacta."
      />

      <section className="grid gap-6 xl:grid-cols-[0.88fr_1.12fr]">
        <div className="space-y-6">
          <TutorPetAppointmentFlow
            id="novo-tutor-pet"
            professionals={activeProfessionals}
            services={services}
            title="Novo tutor + pet"
            detail="A entrada principal continua unica: tutor, pet e opcao de fechar o agendamento na mesma jornada."
          />

          <Card>
            <CardHeader
              eyebrow="Acao secundaria"
              title={editingPet ? "Editar pet isolado" : "Cadastrar apenas pet"}
              detail="Use o formulario isolado quando o tutor ja existe e voce so precisa complementar o prontuario."
            />
            <div className="p-5">
              <ActionForm action={upsertPetAction} className="grid gap-4 md:grid-cols-2">
                <input type="hidden" name="id" value={editingPet?.id ?? ""} />
                <Field label="Tutor">
                  <Select name="customerId" defaultValue={editingPet?.customerId ?? ""}>
                    <option value="" disabled>Selecione</option>
                    {customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.fullName}</option>)}
                  </Select>
                </Field>
                <Field label="Nome"><TextInput name="name" placeholder="Luna" defaultValue={editingPet?.name} /></Field>
                <Field label="Especie"><TextInput name="species" placeholder="Canina" defaultValue={editingPet?.species} /></Field>
                <Field label="Raca"><TextInput name="breed" placeholder="Shih-tzu" defaultValue={editingPet?.breed ?? ""} /></Field>
                <Field label="Idade"><TextInput name="ageYears" type="number" min="0" defaultValue={editingPet?.ageYears ?? ""} /></Field>
                <Field label="Peso (kg)"><TextInput name="weightKg" type="number" step="0.1" min="0" defaultValue={editingPet?.weightKg?.toString() ?? ""} /></Field>
                <Field label="Sexo"><TextInput name="sex" placeholder="Femea" defaultValue={editingPet?.sex ?? ""} /></Field>
                <Field label="Alergias"><TextInput name="allergies" placeholder="Sem registro" defaultValue={editingPet?.allergies ?? ""} /></Field>
                <Field label="Vacinas" className="md:col-span-2"><TextArea name="vaccines" placeholder="Resumo das vacinas ou protocolo" defaultValue={typeof editingPet?.vaccines === "string" ? editingPet.vaccines : ""} /></Field>
                <Field label="Observacoes clinicas" className="md:col-span-2"><TextArea name="medicalNotes" placeholder="Condicoes, comportamento, riscos e observacoes medicas" defaultValue={editingPet?.medicalNotes ?? ""} /></Field>
                <SubmitButton className="md:col-span-2 bg-white text-slate-700 ring-1 ring-slate-200" pendingLabel="Salvando pet...">Salvar pet isolado</SubmitButton>
              </ActionForm>
            </div>
          </Card>
        </div>

        <Card>
          <CardHeader
            eyebrow="Leitura clinica"
            title="Pets com contexto"
            detail="Tutor, alergias, ultimo atendimento e proximo retorno na mesma superficie."
            action={
              <div className="hidden items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-500 md:flex">
                <Search className="size-4" />
                Busca rapida por nome ou tutor
              </div>
            }
          />
          <div className="space-y-4 p-6">
            {pets.length === 0 ? (
              <EmptyState
                title="Nenhum pet cadastrado ainda."
                detail="Comece adicionando tutor e pet juntos para criar o primeiro prontuário da clínica."
                action={<Link href="/pets#novo-tutor-pet" className="rounded-2xl bg-[color:var(--color-primary)] px-4 py-3 text-sm font-semibold text-white">Novo tutor + pet</Link>}
              />
            ) : (
              pets.map((pet) => {
                const upcoming = pet.appointments.find((appointment) => appointment.startsAt >= new Date());
                const lastVisit = pet.appointments.find((appointment) => appointment.startsAt < new Date()) ?? pet.appointments[0];

                return (
                  <article key={pet.id} className="premium-hover rounded-lg border border-slate-100 bg-white p-5 shadow-[0_14px_36px_rgba(15,23,42,0.045)] hover:border-teal-200">
                    <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex min-w-0 gap-3">
                          <div className="grid size-12 shrink-0 place-items-center rounded-lg bg-teal-50 text-base font-semibold text-teal-700 ring-1 ring-teal-100">
                            {pet.name.slice(0, 1).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-xl font-semibold tracking-tight text-slate-950">{pet.name}</h3>
                            <StatusBadge status={upcoming ? "healthy" : "warning"} label={upcoming ? "Vacinação em dia" : "Acompanhar"} />
                          </div>
                            <p className="mt-1 text-sm font-medium text-slate-600">
                              {pet.species} {pet.breed ? `- ${pet.breed}` : ""} · Tutor {pet.customer.fullName}
                            </p>
                          </div>
                        </div>

                        <div className="mt-4 grid gap-3 md:grid-cols-4">
                          {[
                            { label: "Idade", value: pet.ageYears ? `${pet.ageYears} anos` : "Não informada" },
                            { label: "Peso", value: pet.weightKg ? `${pet.weightKg.toString()} kg` : "Não informado" },
                            { label: "Último atendimento", value: lastVisit ? formatDateOnly(lastVisit.startsAt) : "Sem histórico" },
                            { label: "Próximo retorno", value: upcoming ? formatDateOnly(upcoming.startsAt) : "Sem agenda" }
                          ].map((item) => (
                            <div key={item.label} className="rounded-lg border border-slate-100 bg-slate-50/75 p-3">
                              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">{item.label}</p>
                              <p className="mt-1 text-sm font-semibold text-slate-900">{item.value}</p>
                            </div>
                          ))}
                        </div>

                        <div className="mt-3 grid gap-3 lg:grid-cols-[0.8fr_1.2fr]">
                          <div className="rounded-lg border border-teal-100 bg-teal-50/70 p-3">
                            <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-teal-700"><HeartPulse className="size-4" /> Vacinação</p>
                            <p className="mt-1 text-sm text-teal-900">{typeof pet.vaccines === "string" && pet.vaccines ? pet.vaccines : "Sem pendência registrada"}</p>
                          </div>
                          <div className="rounded-lg border border-slate-100 bg-slate-50/75 p-3">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">Observações clínicas</p>
                            <p className="mt-1 text-sm text-slate-600">{pet.medicalNotes || "Sem observações registradas."}</p>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Link href={`/pets?edit=${pet.id}`} className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700">
                          Editar
                        </Link>
                        <Link href={`/pets/${pet.id}`} className="rounded-2xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm font-semibold text-teal-700">
                          Ver timeline
                        </Link>
                        <Link href={`/agenda?prefillCustomerId=${pet.customerId}&prefillPetId=${pet.id}`} className="rounded-2xl bg-[color:var(--color-primary)] px-4 py-3 text-sm font-semibold text-white">
                          Abrir atendimento
                        </Link>
                        <form action={deletePetSubmit}>
                          <input type="hidden" name="id" value={pet.id} />
                          <ConfirmSubmitButton confirmMessage={`Excluir o pet ${pet.name}?`} className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
                            Excluir
                          </ConfirmSubmitButton>
                        </form>
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </Card>
      </section>

      <Card>
        <CardHeader eyebrow="Visão clínica" title="Prontuários prontos para atendimento" detail="Informações essenciais para triagem, encaixe e continuidade de cuidado." />
        <div className="grid gap-4 p-5 md:grid-cols-3">
          {[
            "Tutor e pet conectados desde o primeiro cadastro.",
            "Último atendimento e retorno sempre visíveis.",
            "Vacinação e observações clínicas no mesmo cartão."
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
