import type { ReactNode } from "react";

import { PawPrint, UserRound } from "lucide-react";

import { StatusBadge, type StatusTone } from "@/components/ui/status-badge";
import { cn } from "@/lib/utils";

export function TimelineItem({
  title,
  detail,
  pet,
  tutor,
  service,
  time,
  status,
  accent = "primary",
  action
}: {
  title: string;
  detail: string;
  pet?: string;
  tutor?: string;
  service?: string;
  time: string;
  status?: { label: string; tone: StatusTone };
  accent?: "primary" | "success" | "warning" | "neutral";
  action?: ReactNode;
}) {
  const accentClass = {
    primary: "bg-[color:var(--color-primary)]",
    success: "bg-[color:var(--color-success)]",
    warning: "bg-[color:var(--color-warning)]",
    neutral: "bg-slate-300"
  } as const;

  return (
    <div className="flex gap-3 sm:gap-4">
      <div className="flex w-16 shrink-0 flex-col items-center">
        <span className="rounded-full bg-white px-2.5 py-1 text-sm font-semibold text-slate-900 ring-1 ring-slate-200">{time}</span>
        <span className={cn("mt-3 h-full min-h-20 w-1 rounded-full", accentClass[accent])} />
      </div>
      <div className="premium-hover flex-1 rounded-lg border border-slate-100 bg-white/95 p-4 shadow-[0_12px_34px_rgba(15,23,42,0.05)]">
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="text-base font-semibold text-slate-950">{title}</h4>
              {status ? <StatusBadge status={status.tone} label={status.label} /> : null}
            </div>
            {pet || tutor || service ? (
              <div className="mt-3 grid gap-2 text-sm text-slate-600 sm:grid-cols-3">
                {pet ? <span className="flex items-center gap-2 rounded-lg bg-teal-50 px-3 py-2 text-teal-800"><PawPrint className="size-4" />{pet}</span> : null}
                {tutor ? <span className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-slate-700"><UserRound className="size-4" />{tutor}</span> : null}
                {service ? <span className="rounded-lg bg-sky-50 px-3 py-2 text-sky-800">{service}</span> : null}
              </div>
            ) : null}
            <p className="mt-3 text-sm leading-5 text-slate-500">{detail}</p>
          </div>
          {action}
        </div>
      </div>
    </div>
  );
}
