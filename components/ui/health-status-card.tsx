import { StatusBadge, type StatusTone } from "@/components/ui/status-badge";
import { cn } from "@/lib/utils";

export function HealthStatusCard({
  label,
  value,
  status,
  helper,
  className
}: {
  label: string;
  value: string;
  status: { label: string; tone: StatusTone };
  helper: string;
  className?: string;
}) {
  return (
    <div className={cn("rounded-[24px] border border-slate-100 bg-slate-50/80 p-4", className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-2">
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="text-base font-semibold text-slate-950">{value}</p>
        </div>
        <StatusBadge status={status.tone} label={status.label} />
      </div>
      <p className="mt-3 text-sm text-slate-500">{helper}</p>
    </div>
  );
}
