import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

const variants = {
  primary: "bg-teal-50 text-teal-700 ring-1 ring-teal-100",
  success: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100",
  warning: "bg-amber-50 text-amber-700 ring-1 ring-amber-100",
  neutral: "bg-slate-100 text-slate-600 ring-1 ring-slate-200"
} as const;

export function Badge({
  children,
  variant = "neutral",
  className
}: {
  children: ReactNode;
  variant?: keyof typeof variants;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-[0.12em] uppercase", variants[variant], className)}>
      {children}
    </span>
  );
}
