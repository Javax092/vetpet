"use client";

import { useActionState } from "react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type ActionResult = { ok: boolean; message: string };

const initialState: ActionResult = { ok: true, message: "" };

export function ActionForm({
  action,
  children,
  className
}: {
  action: (formData: FormData) => Promise<ActionResult>;
  children: ReactNode;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState(
    async (_: ActionResult, formData: FormData) => action(formData),
    initialState
  );

  return (
    <form action={formAction} className={cn("space-y-3", className)}>
      {children}
      {state.message ? (
        <p className={cn("rounded-2xl border px-4 py-3 text-sm shadow-sm", state.ok ? "border-emerald-100 bg-emerald-50 text-emerald-700" : "border-rose-100 bg-rose-50 text-rose-700")}>
          {state.message}
        </p>
      ) : null}
      {pending ? <p className="text-xs uppercase tracking-[0.18em] text-slate-400">Salvando alteracoes...</p> : null}
    </form>
  );
}
