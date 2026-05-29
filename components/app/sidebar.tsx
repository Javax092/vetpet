"use client";

import { ChevronRight, PawPrint, Stethoscope } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { StatusBadge } from "@/components/ui/status-badge";
import { navigation } from "@/lib/navigation";
import { cn } from "@/lib/utils";

if (process.env.NODE_ENV === "development") {
  const hrefs = navigation.flatMap((group) => group.items.map((item) => item.href));
  const duplicated = hrefs.filter((href, index) => hrefs.indexOf(href) !== index);

  if (duplicated.length > 0) {
    console.warn("[sidebar] Rotas duplicadas:", duplicated);
  }
}

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="sticky top-0 hidden h-screen w-[264px] shrink-0 flex-col py-4 lg:flex">
      <div className="h-full rounded-lg border border-[color:var(--color-border)] bg-white/95 p-4 shadow-[0_24px_70px_rgba(15,23,42,0.08)] backdrop-blur">
        <div className="relative overflow-hidden rounded-lg bg-[linear-gradient(135deg,#14b8a6_0%,#0ea5e9_100%)] p-5 text-white shadow-[0_18px_42px_rgba(20,184,166,0.24)]">
          <div className="absolute -right-8 -top-8 grid size-28 place-items-center rounded-full border border-white/15 text-white/20">
            <PawPrint className="size-16" />
          </div>
          <div className="relative flex items-center gap-3">
            <div className="grid size-12 place-items-center rounded-lg bg-white/18 text-white shadow-sm">
              <PawPrint className="size-6" />
            </div>
            <div>
              <h1 className="text-xl font-semibold tracking-tight">VetFlow</h1>
              <p className="text-sm font-medium text-cyan-50">Sistema veterinário</p>
            </div>
          </div>
          <p className="relative mt-4 text-sm leading-6 text-cyan-50/90">Sistema Operacional da Clínica Veterinária.</p>
        </div>
        <div className="mt-4 rounded-lg border border-teal-100 bg-teal-50/70 p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="grid size-10 place-items-center rounded-lg bg-white text-[color:var(--color-primary)] shadow-sm">
                <Stethoscope className="size-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">Clima operacional</p>
                <p className="text-xs text-slate-500">Agenda, tutores e pets em foco</p>
              </div>
            </div>
            <StatusBadge status="healthy" label="Tranquilo" />
          </div>
        </div>
        <nav className="mt-5 flex max-h-[calc(100vh-13rem)] flex-col gap-6 overflow-y-auto pr-1">
          {navigation.map((group) => (
            <div key={group.label}>
              <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">{group.label}</p>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const active = pathname === item.href;
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.id}
                      href={item.href}
                      className={cn(
                        "premium-hover group flex items-center justify-between rounded-lg px-3 py-3 text-sm font-medium",
                        active
                          ? "bg-[linear-gradient(135deg,#14b8a6_0%,#0ea5e9_100%)] text-white shadow-[0_14px_28px_rgba(20,184,166,0.22)]"
                          : "text-slate-600 hover:bg-slate-50 hover:text-slate-950"
                      )}
                    >
                      <span className="flex items-center gap-3">
                        <span className={cn("grid size-9 place-items-center rounded-lg", active ? "bg-white/16" : "bg-slate-100 text-slate-500")}>
                          <Icon className="size-4" />
                        </span>
                        {item.label}
                      </span>
                      <ChevronRight className={cn("size-4 transition", active ? "opacity-100" : "opacity-0 group-hover:opacity-60")} />
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>
    </aside>
  );
}
