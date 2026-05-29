import { ArrowUpRight } from "lucide-react";

import { Card } from "@/components/ui/card";
import type { DashboardMetric } from "@/lib/types";
import { cn } from "@/lib/utils";

const toneClasses = {
  primary: "from-blue-50 to-white text-[color:var(--color-primary)]",
  success: "from-emerald-50 to-white text-[color:var(--color-success)]",
  warning: "from-amber-50 to-white text-[color:var(--color-warning)]",
  neutral: "from-slate-50 to-white text-slate-600"
} as const;

export function MetricCard({ metric }: { metric: DashboardMetric }) {
  return (
    <Card className={cn("overflow-hidden bg-gradient-to-br", toneClasses[metric.tone])}>
      <div className="space-y-5 p-5">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-slate-500">{metric.label}</p>
          <span className="rounded-full border border-white/80 bg-white/90 p-2 shadow-sm">
            <ArrowUpRight className="size-4" />
          </span>
        </div>
        <div>
          <p className="text-3xl font-semibold tracking-tight text-slate-950">{metric.value}</p>
          <div className="mt-2 flex items-center gap-2 text-sm">
            <span className="font-semibold">{metric.delta}</span>
            <span className="text-slate-500">{metric.detail}</span>
          </div>
        </div>
      </div>
    </Card>
  );
}
