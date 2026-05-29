import type { ReactNode } from "react";

import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/utils";

type Column<T> = {
  key: keyof T;
  label: string;
  className?: string;
  render?: (row: T) => ReactNode;
};

export function DataTable<T extends { id: string }>({
  title,
  detail,
  data,
  columns,
  emptyTitle = "Nenhum registro encontrado",
  emptyDetail = "Crie o primeiro item para iniciar a operacao."
}: {
  title: string;
  detail?: string;
  data: T[];
  columns: Column<T>[];
  emptyTitle?: string;
  emptyDetail?: string;
}) {
  return (
    <Card>
      <CardHeader title={title} detail={detail} />
      {data.length === 0 ? <div className="p-6"><EmptyState title={emptyTitle} detail={emptyDetail} /></div> : null}
      <div className="overflow-x-auto">
        <table className={cn("min-w-full text-left", data.length === 0 && "hidden")}>
          <thead>
            <tr className="border-b border-slate-100">
              {columns.map((column) => (
                <th key={String(column.key)} className={cn("px-6 py-4 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400", column.className)}>
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row) => (
              <tr key={row.id} className="border-b border-slate-100/80 transition hover:bg-slate-50/70">
                {columns.map((column) => (
                  <td key={String(column.key)} className="px-6 py-4 text-sm text-slate-700">
                    {column.render ? column.render(row) : String(row[column.key])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
