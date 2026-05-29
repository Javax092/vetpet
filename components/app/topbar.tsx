import { Bell, CalendarClock, MessageCircle, PawPrint, Search, Stethoscope } from "lucide-react";

import { StatusBadge } from "@/components/ui/status-badge";
import { formatRole } from "@/lib/format";

export function Topbar({
  title,
  subtitle,
  userName,
  roleLabel,
  cockpitStats,
  logoutAction
}: {
  title: string;
  subtitle: string;
  userName: string;
  roleLabel: "ADMIN" | "ATTENDANT" | "PROFESSIONAL" | string;
  cockpitStats?: {
    appointments: number;
    confirmedPets: number;
    pendingMessages: number;
    climate: "tranquilo" | "atencao" | "sobrecarga";
  };
  logoutAction: (formData: FormData) => Promise<void>;
}) {
  const today = new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long"
  }).format(new Date());
  const firstName = userName.split(" ")[0] || "Dr(a).";
  const climate = cockpitStats?.climate ?? "tranquilo";
  const climateStyles = {
    tranquilo: "border-emerald-200 bg-emerald-50 text-emerald-700",
    atencao: "border-amber-200 bg-amber-50 text-amber-700",
    sobrecarga: "border-red-200 bg-red-50 text-red-700"
  } as const;
  const climateDot = {
    tranquilo: "bg-emerald-500",
    atencao: "bg-amber-500",
    sobrecarga: "bg-red-500"
  } as const;

  return (
    <header className="surface-grid overflow-hidden rounded-lg border border-slate-200/80 bg-white/95 px-4 py-4 shadow-[0_16px_50px_rgba(15,23,42,0.06)] sm:px-5 sm:py-5">
      <div className="relative flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">VetFlow · Sistema Operacional Veterinário</p>
            <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] ${climateStyles[climate]}`}>
              <span className={`size-2 rounded-full ${climateDot[climate]}`} />
              {climate}
            </span>
          </div>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">Bom dia, Dr(a). {firstName}</h2>
          <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-500">{title} - {subtitle}</p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">
            <CalendarClock className="size-4 text-[color:var(--color-primary)]" />
            {today}
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-teal-100 bg-teal-50 px-3 py-2 text-sm font-medium text-teal-700">
              <Stethoscope className="size-4" />
              {cockpitStats?.appointments ?? 0} atendimentos
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-sky-100 bg-sky-50 px-3 py-2 text-sm font-medium text-sky-700">
              <PawPrint className="size-4" />
              {cockpitStats?.confirmedPets ?? 0} pets confirmados
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-amber-100 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-700">
              <MessageCircle className="size-4" />
              {cockpitStats?.pendingMessages ?? 0} mensagens pendentes
            </span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 xl:justify-end">
          <label className="flex w-full items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-500 sm:w-auto sm:min-w-[260px]">
            <Search className="size-4" />
            <span className="truncate">Buscar tutor, pet, conversa ou serviço</span>
          </label>
          <div className="hidden items-center gap-3 rounded-lg border border-teal-100 bg-teal-50 px-4 py-3 md:flex">
            <Stethoscope className="size-4 text-[color:var(--color-primary)]" />
            <div>
              <p className="text-sm font-medium text-slate-700">Cockpit clinico</p>
              <p className="text-xs text-slate-500">Triagem e agenda sob controle</p>
            </div>
            <StatusBadge status={climate === "tranquilo" ? "healthy" : "warning"} label={climate === "tranquilo" ? "Estavel" : "Atencao"} />
          </div>
          <button className="premium-hover grid size-12 place-items-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:text-slate-950">
            <Bell className="size-4" />
          </button>
          <div className="min-w-0 rounded-lg border border-slate-200 bg-white px-4 py-3">
            <p className="text-sm font-semibold text-slate-900">{userName}</p>
            <p className="text-xs text-slate-500">{formatRole(roleLabel as never)}</p>
          </div>
          <form action={logoutAction}>
            <button className="premium-hover rounded-lg bg-slate-950 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-800">
              Sair
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
