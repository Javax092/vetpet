"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import { registerUserAndWorkspace } from "@/app/actions/auth";
import { Field, TextInput } from "@/components/forms/field";

type RegisterActionState = {
  message: string;
  fieldErrors: Partial<Record<RegisterFieldName, string>>;
};

const initialState: RegisterActionState = {
  message: "",
  fieldErrors: {}
};

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      aria-disabled={pending}
      className="mt-6 w-full rounded-2xl bg-slate-950 px-5 py-4 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
    >
      {pending ? "Criando workspace..." : "Criar workspace"}
    </button>
  );
}

type RegisterFieldName =
  | "workspaceName"
  | "fullName"
  | "whatsappPhone"
  | "email"
  | "password"
  | "confirmPassword";

function FieldError({
  errors,
  name
}: {
  errors: Partial<Record<RegisterFieldName, string>>;
  name: RegisterFieldName;
}) {
  const message = errors[name];

  if (!message) return null;

  return <p className="mt-2 text-sm text-rose-600">{message}</p>;
}

export function RegisterForm() {
  const [state, formAction] = useActionState(registerUserAndWorkspace, initialState);

  return (
    <form action={formAction} className="mt-8">
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Nome da clinica">
          <TextInput
            name="workspaceName"
            placeholder="Clinica VetFlow"
            autoComplete="organization"
            required
          />
          <FieldError errors={state.fieldErrors} name="workspaceName" />
        </Field>

        <Field label="Responsavel">
          <TextInput
            name="fullName"
            placeholder="Nome do administrador"
            autoComplete="name"
            required
          />
          <FieldError errors={state.fieldErrors} name="fullName" />
        </Field>

        <Field label="WhatsApp principal">
          <TextInput
            name="whatsappPhone"
            placeholder="+55 92 99999-0000"
            autoComplete="tel"
          />
          <FieldError errors={state.fieldErrors} name="whatsappPhone" />
        </Field>

        <Field label="E-mail">
          <TextInput
            type="email"
            name="email"
            placeholder="contato@clinica.com"
            autoComplete="email"
            required
          />
          <FieldError errors={state.fieldErrors} name="email" />
        </Field>

        <Field label="Senha">
          <TextInput
            type="password"
            name="password"
            placeholder="Sua senha segura"
            autoComplete="new-password"
            required
          />
          <FieldError errors={state.fieldErrors} name="password" />
        </Field>

        <Field label="Confirmar senha">
          <TextInput
            type="password"
            name="confirmPassword"
            placeholder="Repita a senha"
            autoComplete="new-password"
            required
          />
          <FieldError errors={state.fieldErrors} name="confirmPassword" />
        </Field>
      </div>

      {state.message ? <p className="mt-4 text-sm text-rose-600">{state.message}</p> : null}
      <SubmitButton />
    </form>
  );
}
