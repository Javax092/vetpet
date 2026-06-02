import { AppointmentStatus, ProfessionalStatus } from "@prisma/client";
import Link from "next/link";
import { CalendarCheck2, CircleAlert, ClipboardCheck, RefreshCcw } from "lucide-react";

import { setAppointmentStatusSubmit, upsertAppointmentAction } from "@/app/actions/crud";
import { ScheduleBoard } from "@/components/agenda/schedule-board";
import { PageShell } from "@/components/app/page-shell";
import { ActionForm } from "@/components/forms/action-form";
import { Field, Select, TextArea, TextInput } from "@/components/forms/field";
import { TutorPetAppointmentFlow } from "@/components/forms/tutor-pet-appointment-flow";
import { Card, CardHeader } from "@/components/ui/card";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { EmptyState } from "@/components/ui/empty-state";
import { OperationalCard } from "@/components/ui/operational-card";
import { SectionHeader } from "@/components/ui/section-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { SubmitButton } from "@/components/ui/submit-button";
import { formatAppointmentStatus, formatCurrencyCents, formatDateTime } from "@/lib/format";
import { requireBusiness, requireUser } from "@/server/auth/session";
import { getBusinessOptions, getProfessionalScopeForUser } from "@/server/data/business";
import { listAppointments } from "@/server/data/crud";
import { appointmentFiltersSchema } from "@/server/validation/appointment";

function badgeTone(status: AppointmentStatus) {
  if (status === AppointmentStatus.CONFIRMED || status === AppointmentStatus.CHECKED_IN) return "info" as const;
  if (status === AppointmentStatus.IN_PROGRESS || status === AppointmentStatus.COMPLETED) return "healthy" as const;
  if (status === AppointmentStatus.CANCELLED || status === AppointmentStatus.NO_SHOW || status === AppointmentStatus.RESCHEDULED) return "offline" as const;
  return "warning" as const;
}

export default async function AgendaPage({
  searchParams
}: {
  searchParams: Promise<{
    date?: string;
    professionalId?: string;
    status?: AppointmentStatus;
    edit?: string;
    prefillCustomerId?: string;
    prefillPetId?: string;
    prefillStatus?: AppointmentStatus;
    prefillDate?: string;
    prefillTime?: string;
  }>;
}) {
  const user = await requireUser();
  const business = await requireBusiness();
  const rawParams = await searchParams;
  const params = appointmentFiltersSchema.parse(rawParams);
  const professionalScope = await getProfessionalScopeForUser(business.id, user);
  const effectiveParams = user.role === "PROFESSIONAL"
    ? { ...params, professionalId: professionalScope?.id ?? "__no_professional_scope__" }
    : params;
  const [{ customers, pets, professionals, services }, appointments] = await Promise.all([
    getBusinessOptions(business.id),
    listAppointments(business.id, effectiveParams)
  ]);
  const editingAppointment = appointments.find((item) => item.id === rawParams.edit);
  const activeProfessionals = professionals.filter((professional) => professional.status === ProfessionalStatus.ACTIVE);

  const dateFilter = params.date ?? rawParams.prefillDate ?? new Date().toISOString().slice(0, 10);
  const prefillCustomerId = rawParams.prefillCustomerId ?? "";
  const prefillPetId = rawParams.prefillPetId ?? "";
  const prefillStatus = rawParams.prefillStatus ?? AppointmentStatus.CONFIRMED;
  const prefillTime = rawParams.prefillTime ?? "09:00";
  const summary = {
    confirmed: appointments.filter((item) => item.status === AppointmentStatus.CONFIRMED || item.status === AppointmentStatus.CHECKED_IN).length,
    inProgress: appointments.filter((item) => item.status === AppointmentStatus.IN_PROGRESS).length,
    pending: appointments.filter((item) => item.status === AppointmentStatus.PENDING).length,
    delayed: appointments.filter((item) => item.status === AppointmentStatus.RESCHEDULED || item.status === AppointmentStatus.NO_SHOW).length
  };

  const nextAppointment = appointments.find((item) => item.startsAt >= new Date() && item.status !== AppointmentStatus.CANCELLED);
  const grouped = ["08:00", "10:00", "12:00", "14:00", "16:00"].map((time, index, source) => {
    const currentHour = Number(time.slice(0, 2));
    const nextHour = index < source.length - 1 ? Number(source[index + 1].slice(0, 2)) : 20;
    return {
      time,
      slots: appointments
        .filter((item) => {
          const hour = item.startsAt.getHours();
          return hour >= currentHour && hour < nextHour;
        })
        .slice(0, 3)
        .map((item) => ({
          title: `${item.pet.name} · ${item.service.name}`,
          owner: `${item.customer.fullName} · ${item.startsAt.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`,
          variant:
            item.status === AppointmentStatus.CONFIRMED || item.status === AppointmentStatus.CHECKED_IN
              ? "primary"
              : item.status === AppointmentStatus.IN_PROGRESS
                ? "success"
                : item.status === AppointmentStatus.PENDING
                  ? "warning"
                  : "neutral" as "primary" | "success" | "neutral" | "warning"
        }))
    };
  });

  return (
    <PageShell title="Agenda clínica" subtitle="Horários, encaixes e retornos com leitura clara para a recepção.">
      <SectionHeader
        eyebrow="Hoje na agenda"
        title={nextAppointment ? `Proximo atendimento: ${nextAppointment.pet.name} as ${nextAppointment.startsAt.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}` : "Organize a agenda do dia"}
        detail={nextAppointment ? `${nextAppointment.customer.fullName} · ${nextAppointment.service.name} · ${nextAppointment.professional?.fullName ?? "Equipe geral"}` : "Defina filtros, crie encaixes e acompanhe as situacoes sem perder contexto."}
      />

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <OperationalCard title="Confirmados" value={String(summary.confirmed)} detail="Base pronta para recepção e sala" context="Menor risco de ruptura" tone="primary" status={{ label: "Confirmado", tone: "healthy" }} icon={<CalendarCheck2 className="size-5" />} />
        <OperationalCard title="Em atendimento" value={String(summary.inProgress)} detail="Casos em execução agora" context="Acompanhe conclusão e repasse" tone="success" status={{ label: summary.inProgress > 0 ? "Ao vivo" : "Tranquilo", tone: summary.inProgress > 0 ? "healthy" : "info" }} icon={<ClipboardCheck className="size-5" />} />
        <OperationalCard title="Aguardando resposta" value={String(summary.pending)} detail="Atendimentos ainda nao confirmados" context="Recepcao pode agir antes de gerar atraso" tone="warning" status={{ label: summary.pending > 0 ? "Atencao" : "Coberto", tone: summary.pending > 0 ? "warning" : "healthy" }} icon={<CircleAlert className="size-5" />} />
        <OperationalCard title="Risco de atraso" value={String(summary.delayed)} detail="No-show ou reagendamentos no dia" context="Use remarcacao e follow-up rapido" tone="neutral" status={{ label: summary.delayed > 0 ? "Intervir" : "Sem risco", tone: summary.delayed > 0 ? "offline" : "healthy" }} icon={<RefreshCcw className="size-5" />} />
      </section>

      <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <div className="space-y-6">
          {user.role !== "PROFESSIONAL" ? (
            <TutorPetAppointmentFlow
              id="novo-tutor-pet"
              professionals={activeProfessionals}
              services={services}
              defaultDate={dateFilter}
              defaultTime={prefillTime}
              title="Novo tutor + pet"
              detail="Quando o cliente chega sem cadastro, resolva tutor, pet e agendamento sem sair da agenda operacional."
            />
          ) : null}
          {user.role !== "PROFESSIONAL" ? <Card>
            <CardHeader eyebrow="Abrir horario" title={editingAppointment ? "Editar atendimento" : "Novo atendimento"} detail="Crie, ajuste ou confirme horarios sem sair da agenda." />
            <div className="p-5">
              <ActionForm action={upsertAppointmentAction} className="grid gap-4 md:grid-cols-2">
                <input type="hidden" name="id" value={editingAppointment?.id ?? ""} />
                <Field label="Data">
                  <TextInput type="date" name="date" defaultValue={editingAppointment ? editingAppointment.startsAt.toISOString().slice(0, 10) : dateFilter} />
                </Field>
                <Field label="Hora">
                  <TextInput type="time" name="time" defaultValue={editingAppointment ? editingAppointment.startsAt.toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit" }) : prefillTime} />
                </Field>
                <Field label="Tutor">
                  <Select name="customerId" defaultValue={editingAppointment?.customerId ?? prefillCustomerId}>
                    <option value="" disabled>Selecione</option>
                    {customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.fullName}</option>)}
                  </Select>
                </Field>
                <Field label="Pet">
                  <Select name="petId" defaultValue={editingAppointment?.petId ?? prefillPetId}>
                    <option value="" disabled>Selecione</option>
                    {pets.map((pet) => <option key={pet.id} value={pet.id}>{pet.name}</option>)}
                  </Select>
                </Field>
                <Field label="Servico">
                  <Select name="serviceId" defaultValue={editingAppointment?.serviceId ?? ""}>
                    <option value="" disabled>Selecione</option>
                    {services.map((service) => <option key={service.id} value={service.id}>{service.name}</option>)}
                  </Select>
                </Field>
                <Field label="Profissional">
                  <Select name="professionalId" defaultValue={editingAppointment?.professionalId ?? ""}>
                    <option value="">Sem preferencia</option>
                    {professionals.map((professional) => <option key={professional.id} value={professional.id}>{professional.fullName}</option>)}
                  </Select>
                </Field>
                <Field label="Situacao">
                  <Select name="status" defaultValue={editingAppointment?.status ?? prefillStatus}>
                    {Object.values(AppointmentStatus).map((status) => <option key={status} value={status}>{formatAppointmentStatus(status)}</option>)}
                  </Select>
                </Field>
                <Field label="Observacoes" className="md:col-span-2">
                  <TextArea name="notes" placeholder="Jejum, retorno, encaixe urgente ou contexto clinico" defaultValue={editingAppointment?.notes ?? ""} />
                </Field>
                <SubmitButton className="md:col-span-2" pendingLabel="Gravando atendimento...">Salvar atendimento</SubmitButton>
              </ActionForm>
            </div>
          </Card> : null}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader eyebrow="Filtros" title="Refinar o dia" detail="Troque a leitura da agenda por data, profissional ou situacao." />
            <form className="grid gap-4 p-5 md:grid-cols-4">
              <Field label="Data">
                <TextInput type="date" name="date" defaultValue={dateFilter} />
              </Field>
              <Field label="Profissional">
                <Select name="professionalId" defaultValue={params.professionalId ?? ""}>
                  <option value="">Todos</option>
                  {professionals.map((professional) => <option key={professional.id} value={professional.id}>{professional.fullName}</option>)}
                </Select>
              </Field>
              <Field label="Situacao">
                <Select name="status" defaultValue={params.status ?? ""}>
                  <option value="">Todas</option>
                  {Object.values(AppointmentStatus).map((status) => <option key={status} value={status}>{formatAppointmentStatus(status)}</option>)}
                </Select>
              </Field>
              <SubmitButton className="mt-7 bg-white text-slate-700 ring-1 ring-slate-200" pendingLabel="Atualizando...">Aplicar filtros</SubmitButton>
            </form>
          </Card>
          <ScheduleBoard columns={grouped} />
        </div>
      </section>

      <Card>
        <CardHeader eyebrow="Agenda do dia" title="Atendimentos em detalhe" detail="Acompanhe situação, valor e ajuste cada caso com um clique." />
        <div className="space-y-4 p-6">
          {appointments.length === 0 ? (
            <EmptyState title="Nenhum atendimento hoje." detail="Abra um novo horário ou convide tutores para retorno." />
          ) : (
            appointments.map((appointment) => (
              <article key={appointment.id} className="rounded-[26px] border border-slate-100 bg-slate-50/70 p-5 transition hover:border-slate-200 hover:bg-white">
                <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-semibold text-slate-950">{appointment.pet.name}</h3>
                      <StatusBadge status={badgeTone(appointment.status)} label={formatAppointmentStatus(appointment.status)} />
                      {nextAppointment?.id === appointment.id ? <StatusBadge status="info" label="Proximo" /> : null}
                    </div>
                    <p className="text-sm text-slate-600">
                      {appointment.customer.fullName} · {appointment.service.name} · {appointment.professional?.fullName ?? "Equipe geral"}
                    </p>
                    <div className="flex flex-wrap gap-3 text-sm text-slate-500">
                      <span>{formatDateTime(appointment.startsAt)}</span>
                      <span>{formatCurrencyCents(appointment.priceCents)}</span>
                      <span>Origem {appointment.source}</span>
                    </div>
                    {appointment.notes ? <p className="text-sm text-slate-500">{appointment.notes}</p> : null}
                  </div>

                  {user.role !== "PROFESSIONAL" ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <form action={setAppointmentStatusSubmit}>
                        <input type="hidden" name="id" value={appointment.id} />
                        <input type="hidden" name="status" value={AppointmentStatus.CONFIRMED} />
                        <SubmitButton className="bg-white text-slate-700 ring-1 ring-slate-200" pendingLabel="Confirmando...">Confirmar consulta</SubmitButton>
                      </form>
                      <Link href={`/agenda?date=${dateFilter}&edit=${appointment.id}`} className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700">
                        Remarcar
                      </Link>
                      <form action={setAppointmentStatusSubmit}>
                        <input type="hidden" name="id" value={appointment.id} />
                        <input type="hidden" name="status" value={AppointmentStatus.COMPLETED} />
                        <SubmitButton className="bg-emerald-600" pendingLabel="Concluindo...">Concluir</SubmitButton>
                      </form>
                      <form action={setAppointmentStatusSubmit}>
                        <input type="hidden" name="id" value={appointment.id} />
                        <input type="hidden" name="status" value={AppointmentStatus.CANCELLED} />
                        <ConfirmSubmitButton confirmMessage={`Cancelar o atendimento de ${appointment.pet.name}?`} className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700" pendingLabel="Cancelando...">
                          Cancelar
                        </ConfirmSubmitButton>
                      </form>
                    </div>
                  ) : null}
                </div>
              </article>
            ))
          )}
        </div>
      </Card>

      <Card>
        <CardHeader eyebrow="Regras inteligentes" title="Governanca dos horarios" detail="A operacao usa disponibilidade real e evita conflito antes de gravar no banco." />
        <div className="grid gap-4 p-5 md:grid-cols-3">
          {[
            "Nunca cria horario ocupado ou fora do expediente configurado.",
            "Valida profissional, duracao do servico e janela operacional antes de salvar.",
            "Escala para humano quando ha ambiguidade, urgencia ou indisponibilidade."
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
