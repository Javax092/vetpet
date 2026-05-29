import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function SectionHeader({
  eyebrow,
  title,
  detail,
  action,
  className
}: {
  eyebrow?: string;
  title: string;
  detail?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-4 md:flex-row md:items-end md:justify-between", className)}>
      <div className="space-y-2">
        {eyebrow ? <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[color:var(--color-primary)]">{eyebrow}</p> : null}
        <div className="space-y-1">
          <h3 className="text-2xl font-semibold tracking-tight text-slate-950">{title}</h3>
          {detail ? <p className="max-w-3xl text-sm text-slate-500">{detail}</p> : null}
        </div>
      </div>
      {action}
    </div>
  );
}
