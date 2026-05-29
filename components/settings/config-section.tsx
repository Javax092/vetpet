import { Card, CardHeader } from "@/components/ui/card";
import { HealthStatusCard } from "@/components/ui/health-status-card";
import type { StatusTone } from "@/components/ui/status-badge";

export function ConfigSection({
  eyebrow,
  title,
  detail,
  fields
}: {
  eyebrow: string;
  title: string;
  detail: string;
  fields: Array<{ label: string; value: string; helper: string; status: { label: string; tone: StatusTone } }>;
}) {
  return (
    <Card>
      <CardHeader eyebrow={eyebrow} title={title} detail={detail} />
      <div className="grid gap-4 p-5 md:grid-cols-2">
        {fields.map((field) => (
          <HealthStatusCard key={field.label} label={field.label} value={field.value} helper={field.helper} status={field.status} />
        ))}
      </div>
    </Card>
  );
}
