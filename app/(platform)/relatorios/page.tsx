import { BarChart3, CalendarDays, CircleDollarSign, PawPrint, Stethoscope, UsersRound } from "lucide-react";

import { PageShell } from "@/components/app/page-shell";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { OperationalCard } from "@/components/ui/operational-card";
import { SectionHeader } from "@/components/ui/section-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatCurrencyCents } from "@/lib/format";
import { requireRole } from "@/server/auth/guards";
import { requireBusiness } from "@/server/auth/session";
import { getReportsData } from "@/server/data/reports";

export default async function ReportsPage() {
  await requireRole(["ADMIN"]);
  const business = await requireBusiness();
  const reports = await getReportsData(business.id);
  const hasOperationalData =
    reports.summary.monthAppointments > 0 ||
    reports.summary.customerCount > 0 ||
    reports.summary.petCount > 0 ||
    reports.summary.activeServiceCount > 0;

  return (
    <PageShell title="Relatorios" subtitle="Indicadores reais de agenda, receita, base ativa e performance operacional.">
      <SectionHeader
        eyebrow="Dados reais"
        title="Visao gerencial da clinica"
        detail="Os indicadores abaixo sao calculados a partir dos registros do workspace atual."
      />

      {!hasOperationalData ? (
        <Card>
          <div className="p-6">
            <EmptyState
              title="Sem dados suficientes para relatorios"
              detail="Cadastre clientes, pets, servicos e agendamentos para liberar indicadores reais. Nenhum numero demonstrativo sera exibido aqui."
            />
          </div>
        </Card>
      ) : (
        <>
          <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <OperationalCard
              title="Receita do mes"
              value={formatCurrencyCents(reports.summary.revenueMonthCents)}
              detail="Agendamentos nao cancelados no mes atual"
              context={`${reports.summary.monthAppointments} atendimentos no periodo`}
              tone="success"
              status={{ label: reports.summary.revenueMonthCents > 0 ? "Real" : "Sem receita", tone: reports.summary.revenueMonthCents > 0 ? "healthy" : "warning" }}
              icon={<CircleDollarSign className="size-5" />}
            />
            <OperationalCard
              title="Agenda hoje"
              value={String(reports.summary.todayAppointments)}
              detail="Carga operacional do dia"
              context="Calculado pela agenda real"
              tone="primary"
              status={{ label: reports.summary.todayAppointments > 0 ? "Em operacao" : "Livre", tone: reports.summary.todayAppointments > 0 ? "info" : "warning" }}
              icon={<CalendarDays className="size-5" />}
            />
            <OperationalCard
              title="Taxa de comparecimento"
              value={`${reports.summary.attendanceRate}%`}
              detail="Finalizados sobre finalizados, cancelados e faltas"
              context={`${reports.summary.noShowMonth} faltas no mes`}
              tone="warning"
              status={{ label: reports.summary.attendanceRate >= 80 ? "Saudavel" : "Monitorar", tone: reports.summary.attendanceRate >= 80 ? "healthy" : "warning" }}
              icon={<BarChart3 className="size-5" />}
            />
            <OperationalCard
              title="Base ativa"
              value={String(reports.summary.customerCount)}
              detail={`${reports.summary.petCount} pets cadastrados`}
              context={`${reports.summary.activeServiceCount} servicos ativos`}
              tone="neutral"
              status={{ label: "Workspace atual", tone: "info" }}
              icon={<UsersRound className="size-5" />}
            />
          </section>

          <section className="grid gap-6 xl:grid-cols-2">
            <Card>
              <CardHeader
                eyebrow="Catalogo"
                title="Performance por servico"
                detail="Volume de atendimentos vinculados no mes atual."
              />
              <div className="space-y-3 p-5">
                {reports.servicesPerformance.length === 0 ? (
                  <EmptyState title="Nenhum servico cadastrado" detail="Crie servicos para acompanhar volume e ticket." />
                ) : (
                  reports.servicesPerformance.map((service) => (
                    <div key={service.id} className="rounded-lg border border-slate-100 bg-slate-50/80 p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="font-semibold text-slate-900">{service.name}</p>
                          <p className="mt-1 text-sm text-slate-500">{service.category} · {service.durationMinutes} min</p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-slate-950">{service._count.appointments}</p>
                          <p className="text-xs text-slate-500">atendimentos</p>
                        </div>
                      </div>
                      <div className="mt-3 flex items-center justify-between gap-3">
                        <StatusBadge status={service._count.appointments > 0 ? "healthy" : "warning"} label={service._count.appointments > 0 ? "Com movimento" : "Sem movimento"} />
                        <span className="text-sm font-semibold text-slate-700">{formatCurrencyCents(service.priceCents)}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>

            <Card>
              <CardHeader
                eyebrow="Equipe"
                title="Performance por profissional"
                detail="Volume mensal por profissional no workspace atual."
              />
              <div className="space-y-3 p-5">
                {reports.professionalsPerformance.length === 0 ? (
                  <EmptyState title="Nenhum profissional cadastrado" detail="Cadastre a equipe para acompanhar produtividade." />
                ) : (
                  reports.professionalsPerformance.map((professional) => (
                    <div key={professional.id} className="rounded-lg border border-slate-100 bg-slate-50/80 p-4">
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <div className="grid size-10 place-items-center rounded-lg bg-white text-[color:var(--color-primary)]">
                            <Stethoscope className="size-4" />
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900">{professional.fullName}</p>
                            <p className="text-sm text-slate-500">{professional.specialty ?? "Operacao geral"}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-slate-950">{professional._count.appointments}</p>
                          <p className="text-xs text-slate-500">atendimentos</p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </section>

          <Card>
            <CardHeader
              eyebrow="Cobertura"
              title="Indicadores disponíveis agora"
              detail="Esta primeira versao mostra apenas dados comprovados pelo banco."
            />
            <div className="grid gap-4 p-5 md:grid-cols-3">
              {[
                `${reports.summary.completedMonth} atendimentos finalizados no mes`,
                `${reports.summary.cancelledMonth} cancelamentos no mes`,
                `${reports.summary.professionalCount} profissionais cadastrados`
              ].map((item) => (
                <div key={item} className="rounded-lg border border-slate-100 bg-slate-50/75 p-4 text-sm text-slate-600">
                  <PawPrint className="mb-3 size-4 text-[color:var(--color-primary)]" />
                  {item}
                </div>
              ))}
            </div>
          </Card>
        </>
      )}
    </PageShell>
  );
}
