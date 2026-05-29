import { Card, CardHeader } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress-bar";
import { StatusBadge } from "@/components/ui/status-badge";

export function QueuePanel({
  queues
}: {
  queues: Array<{ name: string; queued: number; processing: number; eta: string; healthy: boolean }>;
}) {
  const paused = queues.some((queue) => !queue.healthy);

  return (
    <Card>
      <CardHeader
        eyebrow="Recursos automáticos"
        title={paused ? "Recursos automáticos indisponíveis" : "Recursos automáticos ativos"}
        detail={paused ? "Atendimento manual disponível. Revise as configurações do sistema." : "Mensagens e lembretes operando em segundo plano."}
      />
      <div className="space-y-4 p-5">
        {queues.map((queue) => {
          const load = queue.healthy ? Math.min(100, Math.round((queue.processing / Math.max(queue.queued, 1)) * 100)) : 0;
          return (
            <div key={queue.name} className="rounded-[22px] border border-slate-100 bg-slate-50/80 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-slate-900">{queue.name}</p>
                  <p className="text-sm text-slate-500">{queue.healthy ? `${queue.queued} aguardando · ${queue.eta}` : "O que fazer agora: revisar configurações"}</p>
                </div>
                <StatusBadge status={queue.healthy ? (queue.queued > 20 ? "warning" : "healthy") : "offline"} label={queue.healthy ? `${queue.processing} em curso` : "Indisponível"} />
              </div>
              <div className="mt-3">
                <ProgressBar value={load} />
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
