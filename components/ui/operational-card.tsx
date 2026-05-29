import type { ReactNode } from "react";

import { ArrowUpRight } from "lucide-react";

import { StatusBadge, type StatusTone } from "@/components/ui/status-badge";
import { cn } from "@/lib/utils";

const toneClasses = {
  primary: "from-white via-white to-teal-50/85",
  success: "from-white via-white to-emerald-50/85",
  warning: "from-white via-white to-amber-50/80",
  neutral: "from-white via-white to-sky-50/75"
} as const;

const iconToneClasses = {
  primary: "bg-teal-50 text-teal-700 ring-1 ring-teal-100",
  success: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100",
  warning: "bg-amber-50 text-amber-700 ring-1 ring-amber-100",
  neutral: "bg-sky-50 text-sky-700 ring-1 ring-sky-100"
} as const;

export function OperationalCard({
  title,
  value,
  detail,
  context,
  tone = "neutral",
  status,
  icon,
  actionLabel,
  className
}: {
  title: string;
  value: string;
  detail: string;
  context?: string;
  tone?: keyof typeof toneClasses;
  status?: { label: string; tone: StatusTone };
  icon?: ReactNode;
  actionLabel?: string;
  className?: string;
}) {
  return (
    <section className={cn("premium-hover rounded-lg border border-slate-200/80 bg-gradient-to-br p-4 shadow-[0_16px_42px_rgba(15,23,42,0.055)] sm:p-5", toneClasses[tone], className)}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 space-y-3">
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <div className="space-y-2">
            <p className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">{value}</p>
            <p className="text-sm leading-5 text-slate-500">{detail}</p>
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          <div className={cn("grid size-11 place-items-center rounded-lg", iconToneClasses[tone])}>
            {icon ?? <ArrowUpRight className="size-4" />}
          </div>
          {status ? <StatusBadge status={status.tone} label={status.label} /> : null}
        </div>
      </div>
      {context || actionLabel ? (
        <div className="mt-4 flex items-center justify-between gap-4 border-t border-slate-200/70 pt-3">
          <p className="text-sm leading-5 text-slate-600">{context}</p>
          {actionLabel ? <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[color:var(--color-primary)]">{actionLabel}</span> : null}
        </div>
      ) : null}
    </section>
  );
}
