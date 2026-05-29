"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { navigation } from "@/lib/navigation";
import { cn } from "@/lib/utils";

export function MobileNav() {
  const pathname = usePathname();
  const items = navigation.flatMap((group) => group.items).slice(0, 5);

  return (
    <nav className="fixed inset-x-4 bottom-4 z-40 rounded-lg border border-[color:var(--color-border)] bg-white/95 p-2 shadow-[0_18px_40px_rgba(15,23,42,0.18)] backdrop-blur lg:hidden">
      <div className="grid grid-cols-5 gap-1">
        {items.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.id}
              href={item.href}
              className={cn("rounded-lg px-2 py-3 text-center text-[11px] font-semibold", active ? "bg-[linear-gradient(135deg,#14b8a6_0%,#0ea5e9_100%)] text-white" : "text-slate-500")}
            >
              <Icon className="mx-auto mb-1 size-4" />
              {item.label.split(" ")[0]}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
