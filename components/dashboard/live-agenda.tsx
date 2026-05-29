import { Clock3, MapPin, PawPrint } from "lucide-react";

import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge } from "@/components/ui/status-badge";
import { currencyBRL } from "@/lib/utils";

const statusVariant = {
  confirmado: "info",
  aguardando: "warning",
  "em-andamento": "healthy",
  finalizado: "healthy",
  faltou: "offline"
} as const;

const statusLabel = {
  confirmado: "Confirmado",
  aguardando: "Aguardando",
  "em-andamento": "Em atendimento",
  finalizado: "Finalizado",
  faltou: "Faltou"
} as const;

export function LiveAgenda({
  appointments
}: {
  appointments: Array<{
    id: string;
    petName: string;
    tutorName: string;
    service: string;
    professional: string;
    time: string;
    endTime: string;
    status: keyof typeof statusVariant;
    channel: string;
    room: string;
    price: number;
  }>;
}) {
  return (
    <Card>
      <CardHeader
        eyebrow="Agenda em tempo real"
        title="Proximos atendimentos"
        detail="Horários, pets e tutores em leitura rápida"
        action={<StatusBadge status="healthy" label="Atualizando" />}
      />
      <div className="space-y-4 p-6">
        {appointments.length === 0 ? (
          <EmptyState title="Nenhum atendimento hoje." detail="Abra um novo horário ou convide tutores para retorno." />
        ) : null}
        {appointments.map((appointment) => (
          <article key={appointment.id} className="premium-hover rounded-lg border border-slate-100 bg-slate-50/70 p-4 hover:border-teal-200 hover:bg-white">
            <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
              <div className="flex gap-3">
                <div className="grid size-12 shrink-0 place-items-center rounded-lg bg-[color:var(--color-primary-soft)] text-[color:var(--color-primary)]">
                  <PawPrint className="size-5" />
                </div>
                <div>
                  <div className="flex items-center gap-3">
                    <h4 className="text-lg font-semibold text-slate-900">{appointment.petName}</h4>
                    <StatusBadge status={statusVariant[appointment.status]} label={statusLabel[appointment.status]} />
                  </div>
                  <p className="mt-1 text-sm text-slate-500">Tutor: {appointment.tutorName} - Serviço: {appointment.service}</p>
                  <div className="mt-3 flex flex-wrap gap-3 text-sm text-slate-500">
                    <span className="flex items-center gap-2"><Clock3 className="size-4" />{appointment.time} - {appointment.endTime}</span>
                    <span className="flex items-center gap-2"><MapPin className="size-4" />{appointment.room}</span>
                    <span>{appointment.professional}</span>
                  </div>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm font-medium text-slate-500">{appointment.channel}</p>
                <p className="mt-2 text-xl font-semibold text-slate-950">{currencyBRL(appointment.price)}</p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </Card>
  );
}
