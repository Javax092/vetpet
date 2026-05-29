import { AlertTriangle, CheckCircle2, LoaderCircle, XCircle } from "lucide-react";

import { Badge } from "@/components/ui/badge";

const variantByStatus = {
  healthy: "success",
  warning: "warning",
  offline: "warning",
  unconfigured: "neutral",
  info: "primary"
} as const;

const iconByStatus = {
  healthy: CheckCircle2,
  warning: AlertTriangle,
  offline: XCircle,
  unconfigured: LoaderCircle,
  info: CheckCircle2
} as const;

export type StatusTone = keyof typeof variantByStatus;

export function StatusBadge({
  status,
  label
}: {
  status: StatusTone;
  label: string;
}) {
  const Icon = iconByStatus[status];

  return (
    <Badge variant={variantByStatus[status]} className="gap-1.5 px-3 py-1.5 tracking-[0.08em]">
      <Icon className="size-3.5" />
      {label}
    </Badge>
  );
}
