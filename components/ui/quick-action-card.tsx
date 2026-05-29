import type { LucideIcon } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";

export function QuickActionCard({
  href,
  label,
  detail,
  icon: Icon,
  tone = "primary"
}: {
  href: string;
  label: string;
  detail: string;
  icon: LucideIcon;
  tone?: "primary" | "success" | "neutral";
}) {
  const toneClasses = {
    primary: "bg-[linear-gradient(135deg,#14b8a6_0%,#0ea5e9_100%)] text-white",
    success: "bg-[linear-gradient(135deg,#22c55e_0%,#14b8a6_100%)] text-white",
    neutral: "bg-white text-slate-900 border border-slate-200"
  } as const;

  return (
    <Link
      href={href}
      className={cn(
        "premium-hover group flex min-h-32 flex-col justify-between rounded-lg p-5 shadow-[0_18px_40px_rgba(15,23,42,0.08)] hover:shadow-[0_24px_50px_rgba(15,23,42,0.12)]",
        toneClasses[tone]
      )}
    >
      <div className="grid size-12 place-items-center rounded-lg bg-white/14 ring-1 ring-inset ring-white/20">
        <Icon className="size-5" />
      </div>
      <div>
        <p className="text-base font-semibold">{label}</p>
        <p className={cn("mt-1 text-sm", tone === "neutral" ? "text-slate-500" : "text-white/78")}>{detail}</p>
      </div>
    </Link>
  );
}
