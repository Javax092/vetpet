import { Sparkles, Stethoscope, UserRound } from "lucide-react";

import { createTutorWithPet } from "@/app/actions/crud";
import { ActionForm } from "@/components/forms/action-form";
import { Field, Select, TextArea, TextInput } from "@/components/forms/field";
import { Card, CardHeader } from "@/components/ui/card";
import { SubmitButton } from "@/components/ui/submit-button";

export function TutorPetForm() {
  return (
    <Card>
      <CardHeader
        eyebrow="Novo cadastro clinico"
        title="Tutor e pet no mesmo fluxo"
        detail="Cadastre o responsável, vincule o pet e escolha o próximo cuidado em uma única jornada."
      />
      <div className="p-5">
        <ActionForm action={createTutorWithPet} className="space-y-5">
          <input type="hidden" name="redirectDate" value={new Date().toISOString().slice(0, 10)} />

          <section className="rounded-[26px] border border-slate-100 bg-slate-50/80 p-5">
            <div className="mb-4 flex items-start gap-3">
              <div className="grid size-11 place-items-center rounded-2xl bg-white text-slate-700 shadow-sm ring-1 ring-slate-100">
                <UserRound className="size-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-slate-950">Tutor responsavel</h3>
                <p className="text-sm text-slate-500">Se telefone ou e-mail ja existirem, o sistema reutiliza o tutor e vincula somente o novo pet.</p>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Nome">
                <TextInput name="fullName" placeholder="Marina Costa" />
              </Field>
              <Field label="Telefone">
                <TextInput name="phone" placeholder="+55 92 99999-0000" />
              </Field>
              <Field label="E-mail opcional">
                <TextInput name="email" type="email" placeholder="marina@exemplo.com" />
              </Field>
              <Field label="Endereco opcional">
                <TextInput name="address" placeholder="Rua, numero e complemento" />
              </Field>
              <Field label="Cidade" className="md:col-span-1">
                <TextInput name="city" placeholder="Manaus" />
              </Field>
              <Field label="Estado" className="md:col-span-1">
                <TextInput name="state" placeholder="AM" />
              </Field>
              <Field label="Observacoes" className="md:col-span-2">
                <TextArea name="notes" placeholder="Preferencias do tutor, recados e contexto para recepcao." />
              </Field>
            </div>
          </section>

          <section className="rounded-[26px] border border-slate-100 bg-white p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.6)]">
            <div className="mb-4 flex items-start gap-3">
              <div className="grid size-11 place-items-center rounded-2xl bg-[color:var(--color-primary)]/10 text-[color:var(--color-primary)]">
                <Stethoscope className="size-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-slate-950">Pet</h3>
                <p className="text-sm text-slate-500">Capture o minimo clinico necessario para agenda, triagem e continuidade do atendimento.</p>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Nome">
                <TextInput name="name" placeholder="Luna" />
              </Field>
              <Field label="Especie">
                <TextInput name="species" placeholder="Canina" />
              </Field>
              <Field label="Raca">
                <TextInput name="breed" placeholder="Shih-tzu" />
              </Field>
              <Field label="Idade">
                <TextInput name="ageYears" type="number" min="0" placeholder="4" />
              </Field>
              <Field label="Peso (kg)">
                <TextInput name="weightKg" type="number" min="0" step="0.1" placeholder="6.5" />
              </Field>
              <Field label="Sexo">
                <Select name="sex" defaultValue="">
                  <option value="">Selecione</option>
                  <option value="Femea">Femea</option>
                  <option value="Macho">Macho</option>
                </Select>
              </Field>
              <Field label="Alergias">
                <TextInput name="allergies" placeholder="Sem registro" />
              </Field>
              <Field label="Vacinas">
                <TextInput name="vaccines" placeholder="V10, antirrabica, reforco anual" />
              </Field>
              <Field label="Observacoes clinicas" className="md:col-span-2">
                <TextArea name="medicalNotes" placeholder="Comportamento, condicoes, risco anestesico ou contexto medico." />
              </Field>
            </div>
          </section>

          <section className="rounded-[26px] border border-slate-100 bg-slate-950 p-5 text-white">
            <div className="mb-4 flex items-start gap-3">
              <div className="grid size-11 place-items-center rounded-2xl bg-white/10 text-white">
                <Sparkles className="size-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold">Proximo passo</h3>
                <p className="text-sm text-slate-300">Salve apenas o cadastro ou leve tutor e pet direto para a proxima etapa operacional.</p>
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              <SubmitButton type="submit" name="nextStep" value="save" pendingLabel="Salvando cadastro..." className="bg-white text-slate-900 hover:bg-slate-100">
                Salvar cadastro
              </SubmitButton>
              <SubmitButton type="submit" name="nextStep" value="schedule" pendingLabel="Abrindo agenda..." className="bg-emerald-500 text-white hover:bg-emerald-400">
                Salvar e agendar
              </SubmitButton>
              <SubmitButton type="submit" name="nextStep" value="attendance" pendingLabel="Abrindo atendimento..." className="bg-[color:var(--color-primary)] text-white ring-1 ring-white/15">
                Salvar e abrir atendimento
              </SubmitButton>
            </div>
          </section>
        </ActionForm>
      </div>
    </Card>
  );
}
