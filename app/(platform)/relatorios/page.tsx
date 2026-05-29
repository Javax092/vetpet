import { PageShell } from "@/components/app/page-shell";
import { Card, CardHeader } from "@/components/ui/card";
import { reports } from "@/lib/mock-data";

export default function ReportsPage() {
  return (
    <PageShell title="Relatorios" subtitle="Indicadores de faturamento, recorrencia, cancelamento e performance por profissional.">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {reports.map((report) => (
          <Card key={report.label}>
            <div className="p-5">
              <p className="text-sm text-slate-500">{report.label}</p>
              <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">{report.value}</p>
              <p className="mt-2 text-sm text-slate-500">{report.subtitle}</p>
            </div>
          </Card>
        ))}
      </section>
      <Card>
        <CardHeader eyebrow="Cobertura analitica" title="Escopo de relatorios implementado" detail="Base pronta para expandir consultas SQL, filtros e exportacoes." />
        <div className="grid gap-4 p-5 md:grid-cols-3">
          {[
            "Faturamento por periodo e servico",
            "Clientes ativos, recorrentes e em risco",
            "Cancelamentos, no-show e taxa de retorno",
            "Pets recorrentes e campanhas de vacinacao",
            "Performance por veterinario e groomer",
            "Volume por canal, IA e lembretes"
          ].map((item) => (
            <div key={item} className="rounded-[22px] border border-slate-100 bg-slate-50/75 p-4 text-sm text-slate-600">
              {item}
            </div>
          ))}
        </div>
      </Card>
    </PageShell>
  );
}
