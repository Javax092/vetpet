import type { ReactNode } from "react";

import { PawPrint } from "lucide-react";

export function EmptyState({
  title,
  detail,
  action,
  icon
}: {
  title: string;
  detail: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="rounded-lg border border-dashed border-teal-200 bg-[linear-gradient(180deg,rgba(240,253,250,0.82),rgba(255,255,255,0.96))] px-6 py-10 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]">
      <div className="mx-auto grid size-14 place-items-center rounded-lg bg-[color:var(--color-primary-soft)] text-[color:var(--color-primary)]">
        {icon ?? <PawPrint className="size-5" />}
      </div>
      <p className="mt-4 text-lg font-semibold tracking-tight text-slate-900">{title}</p>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">{detail}</p>
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </div>
  );
}
