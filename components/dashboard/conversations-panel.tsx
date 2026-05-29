import { Bot, MessageCircleHeart, Siren, UserRound } from "lucide-react";

import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge } from "@/components/ui/status-badge";

const iconByStatus = {
  ia: Bot,
  humano: UserRound,
  urgencia: Siren
} as const;

const badgeByStatus = {
  ia: "info",
  humano: "unconfigured",
  urgencia: "warning"
} as const;

export function ConversationsPanel({
  conversations
}: {
  conversations: Array<{
    id: string;
    contact: string;
    pet: string;
    preview: string;
    time: string;
    status: keyof typeof iconByStatus;
    unread: number;
    nextAction?: string;
  }>;
}) {
  return (
    <Card>
      <CardHeader eyebrow="Atendimento" title="Central de Atendimento" detail="Tutores, pets e próximas ações em um fluxo claro" />
      <div className="space-y-3 p-5">
        {conversations.length === 0 ? (
          <EmptyState title="Nenhuma conversa pendente." detail="A central está tranquila. Novos contatos aparecerão aqui com tutor, pet e próxima ação." />
        ) : null}
        {conversations.map((item) => {
          const Icon = iconByStatus[item.status];
          return (
            <div key={item.id} className="premium-hover rounded-lg border border-slate-100 bg-slate-50/80 p-4 hover:bg-white">
              <div className="flex items-start justify-between gap-3">
                <div className="flex gap-3">
                  <div className="grid size-11 shrink-0 place-items-center rounded-lg bg-[color:var(--color-secondary)] text-white">
                    <Icon className="size-4" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="font-semibold text-slate-900">{item.contact}</h4>
                      <StatusBadge status={badgeByStatus[item.status]} label={item.status === "ia" ? "Assistido" : item.status === "humano" ? "Humano" : "Atenção"} />
                    </div>
                    <p className="mt-1 flex items-center gap-2 text-sm text-slate-500">
                      <MessageCircleHeart className="size-4 text-[color:var(--color-primary)]" />
                      Pet: {item.pet}
                    </p>
                    <p className="mt-2 text-sm text-slate-600">Motivo: {item.preview}</p>
                    <p className="mt-1 text-sm font-medium text-slate-700">Próxima ação sugerida: {item.nextAction ?? "Assumir conversa e confirmar necessidade do tutor."}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs font-medium text-slate-400">{item.time}</p>
                  {item.unread > 0 ? <p className="mt-2 inline-flex min-w-6 justify-center rounded-full bg-[color:var(--color-primary)] px-2 py-1 text-xs font-semibold text-white">{item.unread}</p> : null}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
