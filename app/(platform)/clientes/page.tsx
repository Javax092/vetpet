import { ProfessionalStatus } from "@prisma/client";
import Link from "next/link";
import { Search } from "lucide-react";

import { deactivateCustomerSubmit, upsertCustomerAction } from "@/app/actions/crud";
import { PageShell } from "@/components/app/page-shell";
import { ActionForm } from "@/components/forms/action-form";
import { Field, TextArea, TextInput } from "@/components/forms/field";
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
import { listCustomers } from "@/server/data/crud";

export default async function CustomersPage({
  searchParams
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  await requireRole(["ADMIN", "ATTENDANT"]);
  const business = await requireBusiness();
  const [{ professionals, services }, customers] = await Promise.all([
    getBusinessOptions(business.id),
    listCustomers(business.id)
  ]);
  const params = await searchParams;
  const editingCustomer = customers.find((item) => item.id === params.edit);
  const activeProfessionals = professionals.filter((professional) => professional.status === ProfessionalStatus.ACTIVE);

  return (
    <PageShell title="Base de tutores" subtitle="Contexto de relacionamento, pets vinculados e proximo passo da recepcao em uma tela util.">
      <SectionHeader
        eyebrow="Relacionamento"
        title={customers.length > 0 ? `${customers.length} tutores na base ativa` : "Comece pela base de tutores"}
        detail="O fluxo principal agora entra como operacao clinica real: tutor e pet juntos, com passagem imediata para agenda ou atendimento."
      />

      <section className="grid gap-6 xl:grid-cols-[0.88fr_1.12fr]">
        <div className="space-y-6">
          <TutorPetAppointmentFlow
            id="novo-tutor-pet"
            professionals={activeProfessionals}
            services={services}
            title="Novo tutor + pet"
            detail="Receba o cliente, vincule o pet e decida se o atendimento ja sai criado ou apenas encaminhado para a agenda."
          />

          <Card>
            <CardHeader
              eyebrow="Acao secundaria"
              title={editingCustomer ? "Editar tutor isolado" : "Cadastrar apenas tutor"}
              detail="Mantenha o cadastro avulso para ajustes pontuais ou importacoes assistidas, sem perder o novo fluxo principal."
            />
            <div className="p-5">
              <ActionForm action={upsertCustomerAction} className="grid gap-4 md:grid-cols-2">
                <input type="hidden" name="id" value={editingCustomer?.id ?? ""} />
                <Field label="Nome completo"><TextInput name="fullName" placeholder="Marina Costa" defaultValue={editingCustomer?.fullName} /></Field>
                <Field label="Telefone"><TextInput name="phone" placeholder="+55 92 99999-0000" defaultValue={editingCustomer?.phone} /></Field>
                <Field label="E-mail"><TextInput name="email" type="email" placeholder="cliente@exemplo.com" defaultValue={editingCustomer?.email ?? ""} /></Field>
                <Field label="Endereco"><TextInput name="address" placeholder="Rua e numero" defaultValue={editingCustomer?.address ?? ""} /></Field>
                <Field label="Cidade"><TextInput name="city" placeholder="Manaus" defaultValue={editingCustomer?.city ?? ""} /></Field>
                <Field label="Estado"><TextInput name="state" placeholder="AM" defaultValue={editingCustomer?.state ?? ""} /></Field>
                <Field label="Contexto de atendimento" className="md:col-span-2"><TextArea name="notes" placeholder="Preferencias, observacoes e combinados com a recepcao" defaultValue={editingCustomer?.notes ?? ""} /></Field>
                <SubmitButton className="md:col-span-2 bg-white text-slate-700 ring-1 ring-slate-200" pendingLabel="Salvando tutor...">Salvar tutor isolado</SubmitButton>
              </ActionForm>
            </div>
          </Card>
        </div>

        <Card>
          <CardHeader
            eyebrow="Leitura operacional"
            title="Tutores com contexto"
            detail="Tutor, pets vinculados, ultimo contato e proximo movimento da agenda."
            action={
              <div className="hidden items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-500 md:flex">
                <Search className="size-4" />
                Busca rapida na base
              </div>
            }
          />
          <div className="space-y-4 p-6">
            {customers.length === 0 ? (
              <EmptyState
                title="Nenhum tutor cadastrado"
                detail="Adicione o primeiro tutor para destravar agenda, pets e conversas do WhatsApp."
                action={<Link href="/clientes#novo-tutor-pet" className="rounded-2xl bg-[color:var(--color-primary)] px-4 py-3 text-sm font-semibold text-white">Novo tutor + pet</Link>}
              />
            ) : (
              customers.map((customer) => {
                const upcoming = customer.appointments.find((appointment) => appointment.startsAt >= new Date());
                const lastVisit = customer.appointments.find((appointment) => appointment.startsAt < new Date()) ?? customer.appointments[0];

                return (
                  <article key={customer.id} className="rounded-[26px] border border-slate-100 bg-slate-50/70 p-5 transition hover:border-slate-200 hover:bg-white">
                    <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-lg font-semibold text-slate-950">{customer.fullName}</h3>
                          <StatusBadge status={customer.isActive ? "healthy" : "offline"} label={customer.isActive ? "Ativo" : "Inativo"} />
                        </div>
                        <p className="text-sm text-slate-500">{customer.phone} · {customer.email ?? "Sem e-mail"} · {customer.city ? `${customer.city}/${customer.state ?? ""}` : "Regiao nao informada"}</p>
                        <div className="flex flex-wrap gap-2">
                          {customer.pets.length > 0 ? customer.pets.map((pet) => (
                            <span key={pet.id} className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600">
                              {pet.name} · {pet.species}
                            </span>
                          )) : (
                            <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-500">Sem pet vinculado</span>
                          )}
                        </div>
                        <div className="grid gap-3 md:grid-cols-2">
                          <div className="rounded-[20px] border border-slate-100 bg-white/85 p-4">
                            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Ultimo atendimento</p>
                            <p className="mt-2 text-sm font-semibold text-slate-900">
                              {lastVisit ? `${lastVisit.pet.name} · ${formatDateOnly(lastVisit.startsAt)}` : "Sem historico"}
                            </p>
                            <p className="mt-1 text-sm text-slate-500">{lastVisit?.service.name ?? "Ainda sem visita registrada"}</p>
                          </div>
                          <div className="rounded-[20px] border border-slate-100 bg-white/85 p-4">
                            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Proximo agendamento</p>
                            <p className="mt-2 text-sm font-semibold text-slate-900">
                              {upcoming ? `${upcoming.pet.name} · ${formatDateOnly(upcoming.startsAt)}` : "Sem retorno agendado"}
                            </p>
                            <p className="mt-1 text-sm text-slate-500">{upcoming?.service.name ?? "Convide para retorno preventivo"}</p>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Link href={`/clientes?edit=${customer.id}`} className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700">
                          Editar
                        </Link>
                        <Link href={`/agenda?prefillCustomerId=${customer.id}`} className="rounded-2xl bg-[color:var(--color-primary)] px-4 py-3 text-sm font-semibold text-white">
                          Novo atendimento
                        </Link>
                        <form action={deactivateCustomerSubmit}>
                          <input type="hidden" name="id" value={customer.id} />
                          <ConfirmSubmitButton confirmMessage={`Desativar o tutor ${customer.fullName}?`} className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
                            Desativar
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
        <CardHeader eyebrow="Qualidade da base" title="O que uma recepcao premium precisa ver" detail="Os cards abaixo orientam o operador para agir sem abrir varias telas." />
        <div className="grid gap-4 p-5 md:grid-cols-3">
          {[
            "Tutor + pet entram juntos no sistema para reduzir atrito de balcao.",
            "Ultimo atendimento e proximo retorno destacados para acao imediata.",
            "O cadastro isolado continua disponivel, mas fica como caminho secundario."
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
