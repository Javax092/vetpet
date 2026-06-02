import type { PetTimelineEventType } from "@prisma/client";

import { formatDateOnly } from "@/lib/format";
import { formatPetTimelineType, petTimelineIcon } from "@/server/data/pet-timeline";

export function PetTimeline({
  events
}: {
  events: Array<{
    id: string;
    type: PetTimelineEventType;
    title: string;
    description?: string | null;
    eventDate: Date;
    createdByUser?: { fullName: string; role: string } | null;
    source: string;
  }>;
}) {
  return (
    <div className="relative space-y-0">
      <div className="absolute left-5 top-2 h-[calc(100%-1rem)] w-px bg-slate-200" />
      {events.map((event) => (
        <article key={event.id} className="relative grid grid-cols-[2.75rem_1fr] gap-3 pb-5">
          <div className="relative z-10 grid size-10 place-items-center rounded-full border border-slate-200 bg-white text-lg shadow-sm">
            {petTimelineIcon(event.type)}
          </div>
          <div className="rounded-lg border border-slate-100 bg-white p-4 shadow-[0_14px_34px_rgba(15,23,42,0.045)]">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">{formatDateOnly(event.eventDate)}</p>
                <h3 className="mt-1 text-base font-semibold text-slate-950">{event.title}</h3>
                <p className="mt-1 text-sm font-medium text-teal-700">{formatPetTimelineType(event.type)}</p>
              </div>
              <span className="w-fit rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-500">
                {event.source}
              </span>
            </div>
            {event.description ? <p className="mt-3 text-sm leading-6 text-slate-600">{event.description}</p> : null}
            {event.createdByUser ? <p className="mt-3 text-xs text-slate-400">Criado por {event.createdByUser.fullName}</p> : null}
          </div>
        </article>
      ))}
    </div>
  );
}
