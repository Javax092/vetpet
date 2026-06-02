import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { CheckCircle2, MessageCircle, PartyPopper, PawPrint, Stethoscope } from "lucide-react";

import {
  finishOnboarding,
  saveClinicStep,
  saveFirstAppointmentStep,
  saveProfessionalStep,
  saveServicesStep,
  saveWhatsAppStep,
  skipWhatsAppStep
} from "@/app/actions/onboarding";
import { OnboardingForm } from "@/components/onboarding/onboarding-form";
import { StepWizard } from "@/components/onboarding/step-wizard";
import { Field, Select, TextInput } from "@/components/forms/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { getSession } from "@/server/auth/session";
import { getOnboardingWorkspace, onboardingDefaultServices, onboardingSteps } from "@/server/data/onboarding";

function stepFromSearch(step?: string, fallback = 1) {
  const parsed = Number(step);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 6) return fallback;
  return parsed;
}

function FieldShell({ title, detail, children }: { title: string; detail: string; children: ReactNode }) {
  return (
    <div className="border-b border-slate-100 p-5 sm:p-7">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-teal-600">Onboarding</p>
      <h2 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">{title}</h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">{detail}</p>
      {children}
    </div>
  );
}

export default async function OnboardingPage({
  searchParams
}: {
  searchParams: Promise<{ step?: string }>;
}) {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  if (!session.business) {
    redirect("/create-workspace");
  }

  if (session.user.role !== "ADMIN") {
    return (
      <main className="grid min-h-screen place-items-center bg-[linear-gradient(180deg,#f8fafc_0%,#eef6f4_100%)] px-4">
        <section className="w-full max-w-xl rounded-lg border border-slate-200 bg-white/95 p-8 shadow-[0_20px_70px_rgba(15,23,42,0.08)]">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Acesso restrito</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">Onboarding administrativo</h1>
          <p className="mt-3 text-sm leading-6 text-slate-500">
            Solicite a um administrador do workspace para concluir esta configuracao.
          </p>
        </section>
      </main>
    );
  }

  const params = await searchParams;
  const requestedStep = stepFromSearch(params.step, undefined);
  const workspace = await getOnboardingWorkspace(session.business.id, requestedStep);
  const progress = workspace.progress;

  if (progress.completed) {
    redirect("/dashboard");
  }

  const currentStep = stepFromSearch(params.step, progress.currentStep);
  const wizardSteps = onboardingSteps.map((step) => ({
    id: step.id,
    label: step.label,
    completed: Boolean(progress[step.key])
  }));

  return (
    <main className="min-h-screen bg-[linear-gradient(180deg,#f8fafc_0%,#eef6f4_100%)]">
      <StepWizard steps={wizardSteps} currentStep={currentStep}>
        {currentStep === 1 ? (
          <>
            <FieldShell title="Dados da clínica" detail="Comece pelo essencial. Essas informações aparecem na operação, mensagens e relatórios.">
              <div className="mt-5 grid gap-3 rounded-lg border border-teal-100 bg-teal-50/70 p-4 text-sm text-teal-900 sm:grid-cols-3">
                <span className="font-semibold">Tempo estimado: 40s</span>
                <span>Identidade da clínica</span>
                <span>Dados reutilizados no WhatsApp</span>
              </div>
            </FieldShell>
            <div className="p-5 sm:p-7">
              <OnboardingForm action={saveClinicStep} className="md:grid-cols-2">
                <Field label="Nome da clínica">
                  <TextInput name="name" defaultValue={workspace.business?.name ?? ""} placeholder="Clínica VetPet Centro" />
                </Field>
                <Field label="Telefone">
                  <TextInput name="phone" defaultValue={workspace.business?.whatsappPhone ?? ""} placeholder="+55 11 3000-0000" />
                </Field>
                <Field label="WhatsApp">
                  <TextInput name="whatsappPhone" defaultValue={workspace.business?.whatsappPhone ?? ""} placeholder="+55 11 99999-0000" />
                </Field>
                <Field label="Logo opcional">
                  <TextInput name="logoUrl" defaultValue={workspace.business?.logoUrl ?? ""} placeholder="https://..." />
                </Field>
                <Field label="Endereço" className="md:col-span-2">
                  <TextInput name="address" defaultValue={workspace.business?.address ?? ""} placeholder="Rua, número, bairro e cidade" />
                </Field>
                <SubmitButton className="md:col-span-2" pendingLabel="Salvando clínica...">Salvar e continuar</SubmitButton>
              </OnboardingForm>
            </div>
          </>
        ) : null}

        {currentStep === 2 ? (
          <>
            <FieldShell title="Profissionais" detail="Cadastre a pessoa que vai aparecer na agenda. Você pode adicionar mais profissionais depois.">
              <div className="mt-5 flex flex-wrap gap-2">
                {workspace.professionals.length === 0 ? (
                  <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-700">Nenhum profissional cadastrado</span>
                ) : (
                  workspace.professionals.map((professional) => (
                    <span key={professional.id} className="rounded-full border border-emerald-100 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700">{professional.fullName}</span>
                  ))
                )}
              </div>
            </FieldShell>
            <div className="p-5 sm:p-7">
              <OnboardingForm action={saveProfessionalStep} className="md:grid-cols-2">
                <Field label="Nome">
                  <TextInput name="fullName" placeholder="Dra. Marina Costa" />
                </Field>
                <Field label="Função">
                  <Select name="role" defaultValue="PROFESSIONAL">
                    <option value="PROFESSIONAL">Profissional</option>
                    <option value="ATTENDANT">Atendimento</option>
                    <option value="ADMIN">Administrador</option>
                  </Select>
                </Field>
                <Field label="Especialidade">
                  <TextInput name="specialty" placeholder="Clínica geral, banho e tosa, dermatologia..." />
                </Field>
                <Field label="Horários">
                  <TextInput name="availability" placeholder="Seg a sex, 08:00-18:00" />
                </Field>
                <input type="hidden" name="schedule" value="" />
                <SubmitButton className="md:col-span-2" pendingLabel="Salvando profissional...">Salvar profissional e continuar</SubmitButton>
              </OnboardingForm>
            </div>
          </>
        ) : null}

        {currentStep === 3 ? (
          <>
            <FieldShell title="Serviços" detail="Ative os serviços mais comuns ou crie um personalizado. Preços podem ser ajustados depois.">
              <div className="mt-5 grid gap-2 sm:grid-cols-2">
                {workspace.services.length === 0 ? (
                  <div className="rounded-lg border border-slate-100 bg-slate-50 p-4 text-sm text-slate-500">Nenhum serviço ativo ainda.</div>
                ) : (
                  workspace.services.slice(0, 6).map((service) => (
                    <div key={service.id} className="rounded-lg border border-emerald-100 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">{service.name}</div>
                  ))
                )}
              </div>
            </FieldShell>
            <div className="p-5 sm:p-7">
              <OnboardingForm action={saveServicesStep}>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {onboardingDefaultServices.map((service) => (
                    <label key={service.name} className="flex items-start gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
                      <input type="checkbox" name="selectedDefaults" value={service.name} defaultChecked className="mt-1 size-4 rounded border-slate-300" />
                      <span>
                        <span className="block font-semibold text-slate-900">{service.name}</span>
                        <span className="text-sm text-slate-500">{service.category} · {service.durationMinutes} min</span>
                      </span>
                    </label>
                  ))}
                </div>
                <div className="grid gap-4 rounded-lg border border-dashed border-slate-200 bg-white p-4 md:grid-cols-4">
                  <Field label="Personalizado" className="md:col-span-2">
                    <TextInput name="customName" placeholder="Ultrassom, cirurgia, hospedagem..." />
                  </Field>
                  <Field label="Duração">
                    <TextInput name="customDurationMinutes" type="number" min="10" placeholder="40" />
                  </Field>
                  <Field label="Preço">
                    <TextInput name="customPrice" placeholder="150,00" />
                  </Field>
                  <input type="hidden" name="customCategory" value="Personalizado" />
                </div>
                <SubmitButton pendingLabel="Criando serviços...">Salvar serviços e continuar</SubmitButton>
              </OnboardingForm>
            </div>
          </>
        ) : null}

        {currentStep === 4 ? (
          <>
            <FieldShell title="WhatsApp" detail="Conecte a Cloud API para testar o canal. O token é salvo criptografado.">
              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                {["Phone Number ID", "Access Token", "Verify Token"].map((item) => (
                  <div key={item} className="flex items-center gap-2 rounded-lg border border-slate-100 bg-slate-50 p-4 text-sm font-medium text-slate-700">
                    <CheckCircle2 className="size-4 text-slate-400" />
                    {item}
                  </div>
                ))}
              </div>
            </FieldShell>
            <div className="p-5 sm:p-7">
              <OnboardingForm action={saveWhatsAppStep} className="md:grid-cols-2">
                <Field label="WhatsApp da clínica">
                  <TextInput name="clinicPhone" defaultValue={workspace.business?.whatsappPhone ?? ""} placeholder="+55 11 99999-0000" />
                </Field>
                <Field label="Phone Number ID">
                  <TextInput name="phoneNumberId" defaultValue={workspace.business?.webhookCredentials?.phoneNumberId ?? ""} />
                </Field>
                <Field label="Access Token" className="md:col-span-2">
                  <TextInput name="accessToken" type="password" placeholder="Cole o token da Meta" />
                </Field>
                <Field label="Verify Token">
                  <TextInput name="verifyToken" defaultValue={workspace.business?.webhookCredentials?.verifyToken ?? ""} />
                </Field>
                <Field label="App Secret opcional">
                  <TextInput name="appSecret" type="password" defaultValue={workspace.business?.webhookCredentials?.appSecret ?? ""} />
                </Field>
                <SubmitButton className="md:col-span-2 bg-slate-950" pendingLabel="Testando conexão...">Testar conexão</SubmitButton>
              </OnboardingForm>
              <form action={skipWhatsAppStep} className="mt-4">
                <button className="w-full rounded-lg border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
                  Configurar WhatsApp depois
                </button>
              </form>
            </div>
          </>
        ) : null}

        {currentStep === 5 ? (
          <>
            <FieldShell title="Primeiro agendamento" detail="Crie um atendimento real para validar cliente, pet, serviço, data e conflito de horário.">
              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                <div className="rounded-lg border border-slate-100 bg-slate-50 p-4 text-sm text-slate-600"><PawPrint className="mb-2 size-4 text-teal-600" />Cliente + pet</div>
                <div className="rounded-lg border border-slate-100 bg-slate-50 p-4 text-sm text-slate-600"><Stethoscope className="mb-2 size-4 text-teal-600" />Serviço</div>
                <div className="rounded-lg border border-slate-100 bg-slate-50 p-4 text-sm text-slate-600"><MessageCircle className="mb-2 size-4 text-teal-600" />Agenda validada</div>
              </div>
            </FieldShell>
            <div className="p-5 sm:p-7">
              <OnboardingForm action={saveFirstAppointmentStep} className="md:grid-cols-2">
                <Field label="Cliente">
                  <TextInput name="customerName" placeholder="Marina Costa" />
                </Field>
                <Field label="Telefone">
                  <TextInput name="customerPhone" placeholder="+55 11 99999-0000" />
                </Field>
                <Field label="Pet">
                  <TextInput name="petName" placeholder="Luna" />
                </Field>
                <Field label="Espécie">
                  <TextInput name="species" placeholder="Canina" />
                </Field>
                <Field label="Serviço">
                  <Select name="serviceId" defaultValue="">
                    <option value="" disabled>Selecione</option>
                    {workspace.services.map((service) => <option key={service.id} value={service.id}>{service.name}</option>)}
                  </Select>
                </Field>
                <Field label="Profissional">
                  <Select name="professionalId" defaultValue="">
                    <option value="">Sem preferência</option>
                    {workspace.professionals.map((professional) => <option key={professional.id} value={professional.id}>{professional.fullName}</option>)}
                  </Select>
                </Field>
                <Field label="Data">
                  <TextInput name="date" type="date" defaultValue={new Date().toISOString().slice(0, 10)} />
                </Field>
                <Field label="Horário">
                  <TextInput name="time" type="time" defaultValue="09:00" />
                </Field>
                <SubmitButton className="md:col-span-2" pendingLabel="Criando primeiro agendamento...">Criar primeiro agendamento</SubmitButton>
              </OnboardingForm>
            </div>
          </>
        ) : null}

        {currentStep === 6 ? (
          <div className="grid min-h-[640px] place-items-center p-5 sm:p-8">
            <div className="w-full max-w-xl text-center">
              <div className="mx-auto grid size-20 place-items-center rounded-full bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
                <PartyPopper className="size-9" />
              </div>
              <h2 className="mt-6 text-3xl font-semibold tracking-tight text-slate-950">🎉 VetPet configurado com sucesso</h2>
              <p className="mt-3 text-sm leading-6 text-slate-500">Sua clínica já tem base operacional para começar a usar o dashboard, agenda, clientes, pets e serviços.</p>
              <div className="mt-7 grid gap-3 text-left">
                {[
                  "Clínica criada",
                  "Profissionais cadastrados",
                  "Serviços cadastrados",
                  "WhatsApp configurado ou pulado",
                  "Primeiro agendamento criado"
                ].map((item, index) => {
                  const done = wizardSteps[index]?.completed;
                  return (
                    <div key={item} className="flex items-center gap-3 rounded-lg border border-slate-100 bg-slate-50 p-4 text-sm font-medium text-slate-700">
                      <CheckCircle2 className={done ? "size-5 text-emerald-600" : "size-5 text-slate-300"} />
                      {item}
                    </div>
                  );
                })}
              </div>
              <form action={finishOnboarding} className="mt-8">
                <button className="w-full rounded-lg bg-slate-950 px-5 py-4 text-sm font-semibold text-white transition hover:bg-slate-800">
                  Ir para Dashboard
                </button>
              </form>
            </div>
          </div>
        ) : null}
      </StepWizard>
    </main>
  );
}
