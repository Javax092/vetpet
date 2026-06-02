"use client";

import { useActionState, useEffect, useState } from "react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type ActionState = { ok: boolean; message: string };
const initialState: ActionState = { ok: true, message: "" };

export function OnboardingForm({
  action,
  children,
  className
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  children: ReactNode;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState(action, initialState);
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    if (!pending) {
      setTimedOut(false);
      return;
    }

    const timeout = window.setTimeout(() => {
      setTimedOut(true);
    }, 10_000);

    return () => window.clearTimeout(timeout);
  }, [pending]);

  return (
    <form
      action={formAction}
      className={cn("grid gap-4", className)}
      onSubmit={(event) => {
        if (pending) {
          event.preventDefault();
        }
      }}
    >
      <fieldset disabled={pending} className={cn("contents", pending ? "pointer-events-none" : "")}>
        {children}
      </fieldset>
      {state.message ? (
        <p className={cn("rounded-lg border px-4 py-3 text-sm", state.ok ? "border-emerald-100 bg-emerald-50 text-emerald-700" : "border-rose-100 bg-rose-50 text-rose-700")}>
          {state.message}
        </p>
      ) : null}
      {pending ? <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Salvando...</p> : null}
      {timedOut ? (
        <p className="rounded-lg border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Esta etapa está demorando mais que o esperado. Aguarde a conclusão ou tente novamente em alguns instantes.
        </p>
      ) : null}
    </form>
  );
}
