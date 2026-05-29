import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/utils";

const toneClasses = {
  primary: "border-blue-200 bg-blue-50 text-blue-900",
  success: "border-emerald-200 bg-emerald-50 text-emerald-900",
  neutral: "border-slate-200 bg-slate-100 text-slate-700",
  warning: "border-amber-200 bg-amber-50 text-amber-900"
} as const;

export function ScheduleBoard({
  columns
}: {
  columns: Array<{
    time: string;
    slots: Array<{
      title: string;
      owner: string;
      variant: keyof typeof toneClasses;
    }>;
  }>;
}) {
  return (
    <Card>
      <CardHeader eyebrow="Agenda profissional" title="Visao diaria operacional" detail="Blocos de horario com leitura rapida de ocupacao e espacos livres" />
      <div className="grid gap-4 p-5 md:grid-cols-5">
        {columns.length === 0 ? <EmptyState title="Nenhuma agenda para o dia" detail="Crie um agendamento para iniciar a grade operacional." /> : null}
        {columns.map((column, index) => (
          <div key={`${column.time}-${index}`} className="rounded-[24px] border border-slate-100 bg-slate-50/70 p-4">
            <div className="mb-4 flex items-center justify-between">
              <h4 className="text-lg font-semibold text-slate-900">{column.time}</h4>
              <span className="text-xs uppercase tracking-[0.18em] text-slate-400">{column.slots.length} blocos</span>
            </div>
            <div className="space-y-3">
              {column.slots.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-white/80 px-3 py-6 text-center text-sm text-slate-400">
                  Janela livre para IA sugerir horario
                </div>
              ) : null}
              {column.slots.map((slot) => (
                <div key={`${column.time}-${slot.owner}-${slot.title}`} className={cn("w-full rounded-[20px] border p-3 text-left shadow-sm", toneClasses[slot.variant])}>
                  <p className="font-semibold">{slot.title}</p>
                  <p className="mt-1 text-sm opacity-80">{slot.owner}</p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
