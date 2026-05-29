"use client";

import { useActionState, useEffect, useState } from "react";
import { CalendarClock, CheckCheck, ChevronLeft, ChevronRight, PawPrint, Sparkles, UserRound } from "lucide-react";
import { useFormStatus } from "react-dom";

import { createTutorWithPet } from "@/app/actions/crud";
import { Field, Select, TextArea, TextInput } from "@/components/forms/field";
import { Card, CardHeader } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type ActionResult = { ok: boolean; message: string };

type FlowProps = {
  id?: string;
  title?: string;
  detail?: string;
  professionals: Array<{ id: string; fullName: string }>;
  services: Array<{ id: string; name: string; durationMinutes: number }>;
  defaultDate?: string;
  defaultTime?: string;
};

type FlowState = {
  fullName: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  state: string;
  notes: string;
  name: string;
  species: string;
  breed: string;
  ageYears: string;
  weightKg: string;
  sex: string;
  allergies: string;
  vaccines: string;
  medicalNotes: string;
  serviceId: string;
  professionalId: string;
  appointmentDate: string;
  appointmentTime: string;
  appointmentNotes: string;
};

const initialActionState: ActionResult = { ok: true, message: "" };

function buildInitialFormState(defaultDate: string, defaultTime: string): FlowState {
  return {
    fullName: "",
    phone: "",
    email: "",
    address: "",
    city: "",
    state: "",
    notes: "",
    name: "",
    species: "",
    breed: "",
    ageYears: "",
    weightKg: "",
    sex: "",
    allergies: "",
    vaccines: "",
    medicalNotes: "",
    serviceId: "",
    professionalId: "",
    appointmentDate: defaultDate,
    appointmentTime: defaultTime,
    appointmentNotes: ""
  };
}

function StepBadge({
  index,
  currentStep,
  label
}: {
  index: number;
  currentStep: number;
  label: string;
}) {
  const active = index === currentStep;
  const completed = index < currentStep;

  return (
    <div className="flex items-center gap-3">
      <div
        className={cn(
          "grid size-10 place-items-center rounded-2xl text-sm font-semibold",
          active
            ? "bg-slate-950 text-white"
            : completed
              ? "bg-emerald-100 text-emerald-700"
              : "bg-slate-100 text-slate-500"
        )}
      >
        {completed ? <CheckCheck className="size-4" /> : index + 1}
      </div>
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Etapa {index + 1}</p>
        <p className="text-sm font-medium text-slate-700">{label}</p>
      </div>
    </div>
  );
}

function FlowSubmitButton({
  nextStep,
  pendingLabel,
  className,
  disabled,
  children
}: {
  nextStep: "save" | "schedule" | "open_agenda";
  pendingLabel: string;
  className?: string;
  disabled?: boolean;
  children: string;
}) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      name="nextStep"
      value={nextStep}
      disabled={pending || disabled}
      className={cn(
        "rounded-2xl px-4 py-3 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60",
        className
      )}
    >
      {pending ? pendingLabel : children}
    </button>
  );
}

export function TutorPetAppointmentFlow({
  id,
  title = "Novo tutor + pet",
  detail = "Cadastre o responsavel, vincule o pet e decida na mesma jornada se o proximo passo termina em agenda ou em atendimento criado.",
  professionals,
  services,
  defaultDate = new Date().toISOString().slice(0, 10),
  defaultTime = "09:00"
}: FlowProps) {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FlowState>(() => buildInitialFormState(defaultDate, defaultTime));
  const [state, formAction, pending] = useActionState(
    async (_: ActionResult, formData: FormData) => createTutorWithPet(formData),
    initialActionState
  );
  const canSchedule = Boolean(form.serviceId && form.appointmentDate && form.appointmentTime);

  useEffect(() => {
    if (state.ok && state.message) {
      setForm(buildInitialFormState(defaultDate, defaultTime));
      setStep(0);
    }
  }, [defaultDate, defaultTime, state]);

  const selectedService = services.find((service) => service.id === form.serviceId);
  const selectedProfessional = professionals.find((professional) => professional.id === form.professionalId);
  const summaryRows = [
    { label: "Tutor", value: form.fullName || "Nao informado" },
    { label: "Contato", value: form.phone || "Nao informado" },
    { label: "Pet", value: form.name || "Nao informado" },
    { label: "Especie", value: form.species || "Nao informado" },
    { label: "Servico", value: selectedService?.name ?? "Sem agendamento agora" },
    { label: "Profissional", value: selectedProfessional?.fullName ?? "Equipe geral" },
    {
      label: "Janela",
      value: form.appointmentDate && form.appointmentTime ? `${form.appointmentDate} as ${form.appointmentTime}` : "Sem horario definido"
    }
  ];

  return (
    <Card id={id}>
      <CardHeader
        eyebrow="Fluxo principal"
        title={title}
        detail={detail}
        action={<div className="rounded-lg border border-teal-100 bg-teal-50 px-4 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-teal-700">Jornada guiada</div>}
      />
      <form action={formAction} className="space-y-5 p-5">
        <input type="hidden" name="redirectDate" value={form.appointmentDate || defaultDate} />
        <input type="hidden" name="redirectTime" value={form.appointmentTime || defaultTime} />
        {Object.entries(form).map(([key, value]) => (
          <input key={key} type="hidden" name={key} value={value} />
        ))}

        <div className="grid gap-3 md:grid-cols-4">
          {["Tutor responsavel", "Pet", "Agendamento opcional", "Resumo"].map((label, index) => (
            <StepBadge key={label} index={index} currentStep={step} label={label} />
          ))}
        </div>

        {step === 0 ? (
          <section className="rounded-lg border border-slate-100 bg-slate-50/80 p-5">
            <div className="mb-5 flex items-start gap-3">
              <div className="grid size-11 place-items-center rounded-lg bg-white text-slate-700 shadow-sm ring-1 ring-slate-100">
                <UserRound className="size-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-slate-950">Tutor responsavel</h3>
                <p className="text-sm text-slate-500">Telefone e e-mail reaproveitam tutor existente quando a base ja tem esse relacionamento.</p>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Nome">
                <TextInput name="fullName" value={form.fullName} onChange={(event) => setForm((current) => ({ ...current, fullName: event.target.value }))} placeholder="Marina Costa" />
              </Field>
              <Field label="Telefone">
                <TextInput name="phone" value={form.phone} onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))} placeholder="+55 92 99999-0000" />
              </Field>
              <Field label="E-mail">
                <TextInput name="email" type="email" value={form.email} onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))} placeholder="marina@exemplo.com" />
              </Field>
              <Field label="Endereco">
                <TextInput name="address" value={form.address} onChange={(event) => setForm((current) => ({ ...current, address: event.target.value }))} placeholder="Rua, numero e complemento" />
              </Field>
              <Field label="Cidade">
                <TextInput name="city" value={form.city} onChange={(event) => setForm((current) => ({ ...current, city: event.target.value }))} placeholder="Manaus" />
              </Field>
              <Field label="Estado">
                <TextInput name="state" value={form.state} onChange={(event) => setForm((current) => ({ ...current, state: event.target.value }))} placeholder="AM" />
              </Field>
              <Field label="Observacoes" className="md:col-span-2">
                <TextArea name="notes" value={form.notes} onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))} placeholder="Preferencias do tutor, contexto e recados para recepcao." />
              </Field>
            </div>
          </section>
        ) : null}

        {step === 1 ? (
          <section className="rounded-lg border border-slate-100 bg-white p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.6)]">
            <div className="mb-5 flex items-start gap-3">
              <div className="grid size-11 place-items-center rounded-lg bg-[color:var(--color-primary)]/10 text-[color:var(--color-primary)]">
                <PawPrint className="size-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-slate-950">Pet</h3>
                <p className="text-sm text-slate-500">Capture o necessario para recepcao, sala e continuidade clinica sem transformar a triagem em tabela.</p>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Nome">
                <TextInput name="name" value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} placeholder="Luna" />
              </Field>
              <Field label="Especie">
                <TextInput name="species" value={form.species} onChange={(event) => setForm((current) => ({ ...current, species: event.target.value }))} placeholder="Canina" />
              </Field>
              <Field label="Raca">
                <TextInput name="breed" value={form.breed} onChange={(event) => setForm((current) => ({ ...current, breed: event.target.value }))} placeholder="Shih-tzu" />
              </Field>
              <Field label="Idade">
                <TextInput name="ageYears" type="number" min="0" value={form.ageYears} onChange={(event) => setForm((current) => ({ ...current, ageYears: event.target.value }))} placeholder="4" />
              </Field>
              <Field label="Peso (kg)">
                <TextInput name="weightKg" type="number" min="0" step="0.1" value={form.weightKg} onChange={(event) => setForm((current) => ({ ...current, weightKg: event.target.value }))} placeholder="6.5" />
              </Field>
              <Field label="Sexo">
                <Select name="sex" value={form.sex} onChange={(event) => setForm((current) => ({ ...current, sex: event.target.value }))}>
                  <option value="">Selecione</option>
                  <option value="Femea">Femea</option>
                  <option value="Macho">Macho</option>
                </Select>
              </Field>
              <Field label="Alergias">
                <TextInput name="allergies" value={form.allergies} onChange={(event) => setForm((current) => ({ ...current, allergies: event.target.value }))} placeholder="Sem registro" />
              </Field>
              <Field label="Vacinas">
                <TextInput name="vaccines" value={form.vaccines} onChange={(event) => setForm((current) => ({ ...current, vaccines: event.target.value }))} placeholder="V10, antirrabica, reforco anual" />
              </Field>
              <Field label="Observacoes clinicas" className="md:col-span-2">
                <TextArea name="medicalNotes" value={form.medicalNotes} onChange={(event) => setForm((current) => ({ ...current, medicalNotes: event.target.value }))} placeholder="Condicoes, comportamento e contexto medico para a equipe." />
              </Field>
            </div>
          </section>
        ) : null}

        {step === 2 ? (
          <section className="rounded-lg border border-slate-100 bg-slate-950 p-5 text-white">
            <div className="mb-5 flex items-start gap-3">
              <div className="grid size-11 place-items-center rounded-lg bg-white/10 text-white">
                <CalendarClock className="size-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold">Agendamento opcional</h3>
                <p className="text-sm text-slate-300">Preencha agora se quiser concluir tudo em uma transacao. Se preferir, voce ainda pode apenas abrir a agenda no final.</p>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Servico">
                <Select name="serviceId" value={form.serviceId} onChange={(event) => setForm((current) => ({ ...current, serviceId: event.target.value }))} className="border-white/10 bg-white/10 text-white">
                  <option value="">Selecionar depois</option>
                  {services.map((service) => (
                    <option key={service.id} value={service.id}>
                      {service.name} · {service.durationMinutes} min
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Profissional">
                <Select name="professionalId" value={form.professionalId} onChange={(event) => setForm((current) => ({ ...current, professionalId: event.target.value }))} className="border-white/10 bg-white/10 text-white">
                  <option value="">Equipe geral</option>
                  {professionals.map((professional) => (
                    <option key={professional.id} value={professional.id}>
                      {professional.fullName}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Data">
                <TextInput name="appointmentDate" type="date" value={form.appointmentDate} onChange={(event) => setForm((current) => ({ ...current, appointmentDate: event.target.value }))} className="border-white/10 bg-white/10 text-white" />
              </Field>
              <Field label="Horario">
                <TextInput name="appointmentTime" type="time" value={form.appointmentTime} onChange={(event) => setForm((current) => ({ ...current, appointmentTime: event.target.value }))} className="border-white/10 bg-white/10 text-white" />
              </Field>
              <Field label="Observacoes do atendimento" className="md:col-span-2">
                <TextArea name="appointmentNotes" value={form.appointmentNotes} onChange={(event) => setForm((current) => ({ ...current, appointmentNotes: event.target.value }))} className="border-white/10 bg-white/10 text-white" placeholder="Jejum, encaixe, retorno ou contexto para equipe e recepcao." />
              </Field>
            </div>
          </section>
        ) : null}

        {step === 3 ? (
          <section className="rounded-lg border border-slate-100 bg-[radial-gradient(circle_at_top,_rgba(20,184,166,0.08),_transparent_55%),linear-gradient(180deg,rgba(255,255,255,0.98),rgba(248,250,252,0.98))] p-5 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
            <div className="mb-5 flex items-start gap-3">
              <div className="grid size-11 place-items-center rounded-lg bg-emerald-100 text-emerald-700">
                <Sparkles className="size-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-slate-950">Resumo operacional</h3>
                <p className="text-sm text-slate-500">Revise a entrada. Daqui voce decide se fecha o cadastro, cria o atendimento agora ou segue para a agenda.</p>
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              {summaryRows.map((row) => (
                <div key={row.label} className="rounded-lg border border-slate-100 bg-white/90 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">{row.label}</p>
                  <p className="mt-2 text-sm font-semibold text-slate-900">{row.value}</p>
                </div>
              ))}
            </div>

            <div className="mt-5 rounded-lg border border-slate-100 bg-white/90 p-4 text-sm text-slate-600">
              {selectedService
                ? `Se voce usar "Salvar e agendar", o sistema vai criar o horario com ${selectedService.durationMinutes} minutos e validar conflito antes de gravar.`
                : "Se preferir nao travar o horario agora, use 'Salvar e abrir agenda' para seguir com tutor e pet pre-preenchidos."}
            </div>
          </section>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setStep((current) => Math.max(0, current - 1))}
              disabled={step === 0 || pending}
              className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ChevronLeft className="size-4" />
              Voltar
            </button>
            {step < 3 ? (
              <button
                type="button"
                onClick={() => setStep((current) => Math.min(3, current + 1))}
                disabled={pending}
                className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-950 px-4 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                Avancar
                <ChevronRight className="size-4" />
              </button>
            ) : null}
          </div>

          {step === 3 ? (
            <div className="flex flex-wrap items-center gap-2">
              <FlowSubmitButton nextStep="save" pendingLabel="Salvando cadastro..." className="bg-white text-slate-900 ring-1 ring-slate-200">
                Novo tutor + pet
              </FlowSubmitButton>
              <FlowSubmitButton nextStep="schedule" pendingLabel="Criando atendimento..." className="bg-emerald-600 text-white" disabled={!canSchedule}>
                Salvar e agendar
              </FlowSubmitButton>
              <FlowSubmitButton nextStep="open_agenda" pendingLabel="Abrindo agenda..." className="bg-[color:var(--color-primary)] text-white">
                Salvar e abrir agenda
              </FlowSubmitButton>
            </div>
          ) : null}
        </div>

        {state.message ? (
          <p className={cn("rounded-2xl border px-4 py-3 text-sm shadow-sm", state.ok ? "border-emerald-100 bg-emerald-50 text-emerald-700" : "border-rose-100 bg-rose-50 text-rose-700")}>
            {state.message}
          </p>
        ) : null}

        {pending ? <p className="text-xs uppercase tracking-[0.18em] text-slate-400">Processando jornada clinica...</p> : null}
      </form>
    </Card>
  );
}
