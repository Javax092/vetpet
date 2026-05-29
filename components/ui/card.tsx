import type { HTMLAttributes, ReactNode } from "react";

import { cn } from "@/lib/utils";

export function Card({
  children,
  className,
  ...props
}: {
  children: ReactNode;
  className?: string;
} & HTMLAttributes<HTMLElement>) {
  return <section {...props} className={cn("rounded-lg border border-slate-200/80 bg-white/95 shadow-[0_18px_50px_rgba(15,23,42,0.06)] backdrop-blur", className)}>{children}</section>;
}

export function CardHeader({
  eyebrow,
  title,
  detail,
  action
}: {
  eyebrow?: string;
  title: string;
  detail?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 border-b border-slate-100/90 px-5 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-6 sm:py-5">
      <div className="space-y-1.5">
        {eyebrow ? <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[color:var(--color-primary)]">{eyebrow}</p> : null}
        <div>
          <h3 className="text-lg font-semibold tracking-tight text-slate-900">{title}</h3>
          {detail ? <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">{detail}</p> : null}
        </div>
      </div>
      {action}
    </div>
  );
}
