import type { ReactNode } from "react";
import { CheckCircle2 } from "lucide-react";

import { cn } from "@/lib/utils";

export type WizardStep = {
  id: number;
  label: string;
  completed: boolean;
};

export function StepWizard({
  steps,
  currentStep,
  children
}: {
  steps: WizardStep[];
  currentStep: number;
  children: ReactNode;
}) {
  const completedCount = steps.filter((step) => step.completed).length;
  const percentage = Math.round((completedCount / steps.length) * 100);

  return (
    <div className="mx-auto grid min-h-screen w-full max-w-6xl gap-6 px-4 py-4 sm:px-6 lg:grid-cols-[320px_1fr] lg:py-8">
      <aside className="rounded-lg border border-slate-200 bg-white/95 p-4 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
        <div className="rounded-lg bg-slate-950 p-5 text-white">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-teal-200">Setup VetPet</p>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight">Configure sua clínica</h1>
          <p className="mt-2 text-sm leading-6 text-slate-300">Um fluxo guiado para deixar agenda, equipe, serviços e WhatsApp prontos em poucos minutos.</p>
          <div className="mt-5">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-300">Progresso</span>
              <span className="font-semibold text-white">{percentage}%</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-teal-300 transition-all" style={{ width: `${percentage}%` }} />
            </div>
          </div>
        </div>

        <nav className="mt-4 space-y-2">
          {steps.map((step) => {
            const active = step.id === currentStep;
            return (
              <div
                key={step.id}
                className={cn(
                  "flex items-center gap-3 rounded-lg border px-3 py-3 text-sm",
                  active ? "border-teal-200 bg-teal-50 text-teal-900" : "border-slate-100 bg-slate-50 text-slate-600",
                  step.completed ? "border-emerald-100 bg-emerald-50 text-emerald-800" : ""
                )}
              >
                <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg text-xs font-semibold", step.completed ? "bg-emerald-600 text-white" : active ? "bg-teal-600 text-white" : "bg-white text-slate-500")}>
                  {step.completed ? <CheckCircle2 className="size-4" /> : step.id}
                </span>
                <span className="font-medium">{step.label}</span>
              </div>
            );
          })}
        </nav>
      </aside>

      <section className="rounded-lg border border-slate-200 bg-white/95 shadow-[0_20px_70px_rgba(15,23,42,0.08)]">
        {children}
      </section>
    </div>
  );
}
