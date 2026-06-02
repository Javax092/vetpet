import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BellRing,
  CalendarCheck2,
  CalendarClock,
  CalendarPlus2,
  CheckCircle2,
  Clock3,
  HeartPulse,
  MessageCirclePlus,
  MessagesSquare,
  PawPrint,
  Radar,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Syringe,
  UserPlus2,
  UsersRound,
  WalletCards
} from "lucide-react";

import { PageShell } from "@/components/app/page-shell";
import { ConversationsPanel } from "@/components/dashboard/conversations-panel";
import { LiveAgenda } from "@/components/dashboard/live-agenda";
import { QueuePanel } from "@/components/dashboard/queue-panel";
import { WeeklyChart } from "@/components/dashboard/weekly-chart";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { OperationalCard } from "@/components/ui/operational-card";
import { ProgressBar } from "@/components/ui/progress-bar";
import { QuickActionCard } from "@/components/ui/quick-action-card";
import { SectionHeader } from "@/components/ui/section-header";
import { StatusBadge, type StatusTone } from "@/components/ui/status-badge";
import { TimelineItem } from "@/components/ui/timeline-item";
import { formatDateTime } from "@/lib/format";
import { requireRole } from "@/server/auth/guards";
import { requireBusiness } from "@/server/auth/session";
import { createDashboardFallback, getDashboardData } from "@/server/data/dashboard";
import { getOrCreateOnboardingProgress } from "@/server/data/onboarding";
import { getOfflineQueueOverview, getQueueOverview } from "@/server/data/queue";
import { redirect } from "next/navigation";

type HealthStatus = "Excelente" | "Boa" | "Atenção" | "Crítica";
type FeedEvent = {
  id: string;
  date: Date;
  title: string;
  detail: string;
  label: string;
  icon: typeof UserPlus2;
  tone: "primary" | "success" | "warning" | "neutral";
};

function appointmentTone(status: string) {
  if (status === "CONFIRMED") return "info" as const;
  if (status === "IN_PROGRESS" || status === "CHECKED_IN" || status === "COMPLETED") return "healthy" as const;
  if (status === "PENDING") return "warning" as const;
  return "offline" as const;
}

function appointmentAccent(status: string) {
  if (status === "CONFIRMED") return "primary" as const;
  if (status === "IN_PROGRESS" || status === "CHECKED_IN" || status === "COMPLETED") return "success" as const;
  if (status === "PENDING") return "warning" as const;
  return "neutral" as const;
}

function appointmentLabel(status: string) {
  if (status === "CONFIRMED") return "Confirmado";
  if (status === "PENDING") return "Aguardando";
  if (status === "CHECKED_IN" || status === "IN_PROGRESS") return "Em atendimento";
  if (status === "COMPLETED") return "Finalizado";
  if (status === "NO_SHOW") return "Faltou";
  if (status === "CANCELLED") return "Cancelado";
  if (status === "RESCHEDULED") return "Reagendado";
  return status;
}

function statusFromScore(score: number): HealthStatus {
  if (score >= 86) return "Excelente";
  if (score >= 68) return "Boa";
  if (score >= 42) return "Atenção";
  return "Crítica";
}

function statusTone(status: HealthStatus): StatusTone {
  if (status === "Excelente" || status === "Boa") return "healthy";
  if (status === "Atenção") return "warning";
  return "offline";
}

function hasVaccineSignal(value: string) {
  return /vacina|vacin|v10|v8|raiva|antirrab/i.test(value);
}

function hasReturnSignal(value: string) {
  return /retorno|revisao|reavalia/i.test(value);
}

function daysSince(date?: Date) {
  if (!date) return Number.POSITIVE_INFINITY;
  return Math.floor((Date.now() - date.getTime()) / 86_400_000);
}

export default async function DashboardPage() {
  await requireRole(["ADMIN", "ATTENDANT"]);
  const business = await requireBusiness();
  const onboarding = await getOrCreateOnboardingProgress(business.id);
  if (!onboarding.completed) {
    redirect("/onboarding");
  }
  const [dashboardResult, queuesResult] = await Promise.allSettled([getDashboardData(business.id), getQueueOverview()]);
  const data = dashboardResult.status === "fulfilled" ? dashboardResult.value : createDashboardFallback();
  const queues = queuesResult.status === "fulfilled" ? queuesResult.value : getOfflineQueueOverview("Recursos automáticos indisponíveis");

  const nextAppointment = data.upcomingAppointments[0];
  const pendingConfirmations = data.appointmentsToday.filter((item) => item.status === "PENDING").length;
  const confirmedToday = data.appointmentsToday.filter((item) => item.status === "CONFIRMED" || item.status === "CHECKED_IN" || item.status === "IN_PROGRESS").length;
  const delayedOrLost = data.appointmentsToday.filter((item) => item.status === "NO_SHOW" || item.status === "RESCHEDULED").length;
  const vaccineDue = data.upcomingAppointments.filter((appointment) => hasVaccineSignal(`${appointment.service.name} ${appointment.service.category}`)).length;
  const returnWithoutSchedule = data.recentPets.filter((pet) => {
    const lastAppointment = pet.appointments[0];
    return !lastAppointment || (daysSince(lastAppointment.startsAt) > 90 && !hasReturnSignal(lastAppointment.serviceId));
  }).length;
  const pendingMessages = data.recentConversations.reduce(
    (sum, conversation) => sum + conversation.messages.filter((item) => item.direction === "INBOUND" && item.status !== "READ").length,
    0
  );
  const expectedRevenue = data.appointmentsToday.reduce((sum, appointment) => sum + appointment.priceCents, 0) / 100;
  const automationsPaused = queues.some((queue) => !queue.healthy);
  const unansweredConversations = data.recentConversations.filter((conversation) =>
    conversation.messages.some((message) => message.direction === "INBOUND" && message.status !== "READ")
  ).length;
  const recentNewCustomers = data.recentCustomers.filter((customer) => daysSince(customer.createdAt) <= 7).length;
  const recentNewPets = data.recentPets.filter((pet) => daysSince(pet.createdAt) <= 7).length;

  const risks = [
    pendingConfirmations > 0 ? `${pendingConfirmations} consultas ainda dependem de confirmação.` : null,
    pendingMessages > 0 ? `${pendingMessages} mensagens aguardam leitura ou resposta.` : null,
    delayedOrLost > 0 ? `${delayedOrLost} atendimentos precisam de reagendamento ou recuperação.` : null,
    automationsPaused ? "Recursos automáticos de mensagens e lembretes estão indisponíveis." : null
  ].filter(Boolean) as string[];
  const opportunities = [
    vaccineDue > 0 ? `${vaccineDue} pets podem receber lembrete de vacina.` : null,
    returnWithoutSchedule > 0 ? `${returnWithoutSchedule} tutores estão sem retorno há mais de 90 dias.` : null,
    pendingConfirmations > 0 ? `${pendingConfirmations} consultas aguardam confirmação.` : null,
    recentNewCustomers > 0 ? `${recentNewCustomers} novos tutores podem entrar em régua de relacionamento.` : null,
    unansweredConversations > 0 ? `${unansweredConversations} conversas recentes podem virar atendimento ou agendamento.` : null
  ].filter(Boolean) as string[];
  const primaryOpportunity = opportunities[0] ?? "Rotina estável. Use a agenda para antecipar retornos e manter ocupação.";
  const recommendedAction =
    pendingConfirmations > 0
      ? "Confirmar a agenda pendente antes do próximo horário."
      : pendingMessages > 0
        ? "Responder mensagens abertas e converter pedidos em agenda."
        : vaccineDue > 0
          ? "Disparar lembretes de vacinação para proteger receita preventiva."
          : returnWithoutSchedule > 0
            ? "Reativar tutores sem retorno recente."
            : "Manter acompanhamento da agenda e abrir oportunidades para a semana.";
  const clinicSituation =
    risks.length >= 3
      ? "Operação exige atenção imediata"
      : risks.length > 0
        ? "Operação ativa com pontos de atenção"
        : data.appointmentsToday.length > 0
          ? "Operação em ritmo controlado"
          : "Dia com agenda livre para captação e retornos";
  const climate = risks.length >= 3 ? "sobrecarga" : risks.length > 0 ? "atencao" : "tranquilo";

  const healthItems = [
    { label: "Agenda", score: pendingConfirmations === 0 ? 92 : Math.max(35, 82 - pendingConfirmations * 14), detail: `${data.appointmentsToday.length} consultas hoje`, icon: CalendarCheck2 },
    { label: "Atendimento", score: delayedOrLost === 0 ? 88 : Math.max(30, 76 - delayedOrLost * 18), detail: `${delayedOrLost} ajustes no fluxo`, icon: Stethoscope },
    { label: "Retorno", score: returnWithoutSchedule === 0 ? 86 : Math.max(28, 74 - returnWithoutSchedule * 12), detail: `${returnWithoutSchedule} sem próximo passo`, icon: HeartPulse },
    { label: "Vacinação", score: vaccineDue === 0 ? 80 : Math.max(46, 72 - vaccineDue * 8), detail: `${vaccineDue} alertas preventivos`, icon: Syringe },
    { label: "Mensagens para responder", score: pendingMessages === 0 && !automationsPaused ? 90 : Math.max(25, 78 - pendingMessages * 5 - (automationsPaused ? 22 : 0)), detail: `${pendingMessages} mensagens pendentes`, icon: MessagesSquare }
  ].map((item) => ({ ...item, score: Math.min(100, Math.round(item.score)), status: statusFromScore(item.score) }));
  const operationScore = Math.round(healthItems.reduce((sum, item) => sum + item.score, 0) / healthItems.length);
  const operationStatus = statusFromScore(operationScore);

  const decisionMetrics = [
    {
      title: "Consultas de hoje",
      value: String(data.appointmentsToday.length),
      detail: "Carga real da recepção.",
      context: `${confirmedToday} confirmadas ou em atendimento`,
      tone: "primary" as const,
      status: { label: data.appointmentsToday.length > 0 ? "Em operação" : "Livre", tone: data.appointmentsToday.length > 0 ? ("info" as const) : ("warning" as const) },
      icon: <CalendarClock className="size-5" />
    },
    {
      title: "Confirmações pendentes",
      value: String(pendingConfirmations),
      detail: "Agenda que ainda pode falhar.",
      context: pendingConfirmations > 0 ? "Prioridade da recepção" : "Agenda sem trava visível",
      tone: "warning" as const,
      status: { label: pendingConfirmations > 0 ? "Ação" : "OK", tone: pendingConfirmations > 0 ? ("warning" as const) : ("healthy" as const) },
      icon: <CheckCircle2 className="size-5" />
    },
    {
      title: "Vacinas vencendo",
      value: String(vaccineDue),
      detail: "Prevenção e receita recorrente.",
      context: vaccineDue > 0 ? "Enviar lembrete ativo" : "Sem alerta no radar",
      tone: "success" as const,
      status: { label: vaccineDue > 0 ? "Oportunidade" : "Em dia", tone: vaccineDue > 0 ? ("warning" as const) : ("healthy" as const) },
      icon: <Syringe className="size-5" />
    },
    {
      title: "Retornos sem agendamento",
      value: String(returnWithoutSchedule),
      detail: "Continuidade clínica em risco.",
      context: returnWithoutSchedule > 0 ? "Reativar tutores" : "Retenção coberta",
      tone: "neutral" as const,
      status: { label: returnWithoutSchedule > 0 ? "Recuperar" : "OK", tone: returnWithoutSchedule > 0 ? ("warning" as const) : ("healthy" as const) },
      icon: <HeartPulse className="size-5" />
    },
    {
      title: "Mensagens aguardando resposta",
      value: String(pendingMessages),
      detail: "Atendimento parado no WhatsApp.",
      context: `${data.recentConversations.length} conversas recentes`,
      tone: "neutral" as const,
      status: { label: pendingMessages > 0 ? "Responder" : "Limpo", tone: pendingMessages > 0 ? ("warning" as const) : ("healthy" as const) },
      icon: <MessagesSquare className="size-5" />
    },
    {
      title: "Receita prevista",
      value: expectedRevenue.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }),
      detail: "Estimativa dos atendimentos do dia.",
      context: expectedRevenue > 0 ? "Baseada na agenda" : "Depende de novos horários",
      tone: "success" as const,
      status: { label: expectedRevenue > 0 ? "Prevista" : "Sem agenda", tone: expectedRevenue > 0 ? ("healthy" as const) : ("warning" as const) },
      icon: <WalletCards className="size-5" />
    }
  ];

  const vaccinesDueList = data.upcomingAppointments
    .filter((appointment) => hasVaccineSignal(`${appointment.service.name} ${appointment.service.category}`))
    .slice(0, 4)
    .map((appointment) => ({
      id: appointment.id,
      pet: appointment.pet.name,
      tutor: appointment.customer.fullName,
      date: appointment.startsAt.toLocaleDateString("pt-BR")
    }));

  const returnsToSchedule = data.recentPets
    .filter((pet) => {
      const lastAppointment = pet.appointments[0];
      return !lastAppointment || daysSince(lastAppointment.startsAt) > 90;
    })
    .slice(0, 4)
    .map((pet) => ({
      id: pet.id,
      customerId: pet.customerId,
      pet: pet.name,
      tutor: pet.customer.fullName,
      lastConsultation: pet.appointments[0]?.startsAt.toLocaleDateString("pt-BR") ?? "Sem consulta registrada"
    }));

  const feedEvents: FeedEvent[] = [
    ...data.recentCustomers.map((customer) => ({
      id: `customer-${customer.id}`,
      date: customer.createdAt,
      title: "Novo tutor",
      detail: `${customer.fullName} entrou na base com ${customer._count.pets} pet${customer._count.pets === 1 ? "" : "s"}.`,
      label: "Cadastro",
      icon: UserPlus2,
      tone: "primary" as const
    })),
    ...data.recentPets.map((pet) => ({
      id: `pet-${pet.id}`,
      date: pet.createdAt,
      title: "Novo pet",
      detail: `${pet.name} foi vinculado a ${pet.customer.fullName}.`,
      label: "Prontuário",
      icon: PawPrint,
      tone: "neutral" as const
    })),
    ...data.appointmentsToday
      .filter((appointment) => appointment.status === "CONFIRMED" || appointment.status === "CHECKED_IN")
      .map((appointment) => ({
        id: `confirmed-${appointment.id}`,
        date: appointment.updatedAt,
        title: "Consulta confirmada",
        detail: `${appointment.pet.name} com ${appointment.customer.fullName} às ${appointment.startsAt.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}.`,
        label: "Agenda",
        icon: CalendarCheck2,
        tone: "success" as const
      })),
    ...data.upcomingAppointments
      .filter((appointment) => hasReturnSignal(`${appointment.service.name} ${appointment.notes ?? ""}`))
      .map((appointment) => ({
        id: `return-${appointment.id}`,
        date: appointment.createdAt,
        title: "Retorno agendado",
        detail: `${appointment.pet.name} tem retorno com ${appointment.professional?.fullName ?? "Equipe geral"}.`,
        label: "Retenção",
        icon: HeartPulse,
        tone: "success" as const
      })),
    ...data.upcomingAppointments
      .filter((appointment) => hasVaccineSignal(`${appointment.service.name} ${appointment.service.category}`))
      .map((appointment) => ({
        id: `vaccine-${appointment.id}`,
        date: appointment.createdAt,
        title: "Vacina registrada",
        detail: `${appointment.service.name} para ${appointment.pet.name} em ${appointment.startsAt.toLocaleDateString("pt-BR")}.`,
        label: "Vacinação",
        icon: Syringe,
        tone: "warning" as const
      })),
    ...data.recentConversations.flatMap((conversation) =>
      conversation.messages
        .filter((message) => message.direction === "INBOUND")
        .map((message) => ({
          id: `message-${message.id}`,
          date: message.createdAt,
          title: "Mensagem recebida",
          detail: `${conversation.customer?.fullName ?? conversation.phone}: ${message.content}`,
          label: "WhatsApp",
          icon: MessageCirclePlus,
          tone: "neutral" as const
        }))
    )
  ]
    .sort((a, b) => b.date.getTime() - a.date.getTime())
    .slice(0, 10);

  const liveAgenda = data.upcomingAppointments.map((appointment) => ({
    id: appointment.id,
    petName: appointment.pet.name,
    tutorName: appointment.customer.fullName,
    service: appointment.service.name,
    professional: appointment.professional?.fullName ?? "Equipe geral",
    time: appointment.startsAt.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
    endTime: appointment.endsAt.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
    status: (
      appointment.status === "CONFIRMED"
        ? "confirmado"
        : appointment.status === "PENDING"
          ? "aguardando"
          : appointment.status === "IN_PROGRESS" || appointment.status === "CHECKED_IN"
            ? "em-andamento"
            : appointment.status === "COMPLETED"
              ? "finalizado"
              : "faltou"
    ) as "confirmado" | "aguardando" | "em-andamento" | "finalizado" | "faltou",
    channel: appointment.source,
    room: appointment.professional?.specialty ?? "Operacao geral",
    price: appointment.priceCents / 100
  }));

  const isNewClinic = data.appointmentsToday.length === 0 && data.recentCustomers.length === 0 && data.recentPets.length === 0;

  return (
    <PageShell
      title="Painel da Clínica"
      subtitle="Consultas, vacinas, retornos e atendimento organizados para a equipe."
      cockpitStats={{
        appointments: data.appointmentsToday.length,
        confirmedPets: confirmedToday,
        pendingMessages,
        climate
      }}
    >
      <SectionHeader
        eyebrow="Painel da Clínica"
        title={clinicSituation}
        detail={
          nextAppointment
            ? `Próximo atendimento: ${nextAppointment.pet.name}, ${nextAppointment.startsAt.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}. ${recommendedAction}`
            : recommendedAction
        }
      />

      {isNewClinic ? (
        <EmptyState
          title="Sua central ainda esta vazia"
          detail="Adicione o primeiro tutor, cadastre um pet e abra o primeiro atendimento para ativar a rotina da clinica com dados reais."
          action={
            <Link href="/clientes" className="rounded-lg bg-[color:var(--color-primary)] px-4 py-3 text-sm font-semibold text-white">
              Novo tutor + pet
            </Link>
          }
        />
      ) : null}

      <section className="grid gap-4 xl:grid-cols-[1.35fr_0.65fr]">
        <Card className="overflow-hidden border-teal-200/70 bg-[linear-gradient(135deg,#ffffff_0%,#f0fdfa_48%,#eff6ff_100%)]">
          <div className="grid gap-6 p-5 lg:grid-cols-[1.15fr_0.85fr] lg:p-6">
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={statusTone(operationStatus)} label={operationStatus} />
                <span className="rounded-full border border-white/80 bg-white/70 px-3 py-1 text-xs font-semibold text-slate-600">Score {operationScore}/100</span>
              </div>
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[color:var(--color-primary)]">Situação da clínica</p>
                <h2 className="mt-2 max-w-3xl text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">{clinicSituation}</h2>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">{primaryOpportunity}</p>
              </div>
              <div className="rounded-lg border border-white/80 bg-white/75 p-4">
                <p className="text-base font-semibold text-slate-950">Hoje você tem:</p>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {[
                    `${data.appointmentsToday.length} consultas agendadas`,
                    `${pendingMessages} mensagens aguardando resposta`,
                    `${vaccineDue} vacinas próximas do vencimento`,
                    `${returnWithoutSchedule} retornos para agendar`
                  ].map((item) => (
                    <div key={item} className="flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-sm font-medium text-slate-700 ring-1 ring-slate-100">
                      <CheckCircle2 className="size-4 text-[color:var(--color-primary)]" />
                      {item}
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-sm text-slate-600">Tudo organizado para sua equipe.</p>
              </div>
              <div className="rounded-lg border border-white/80 bg-white/75 p-4">
                <div className="flex items-start gap-3">
                  <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-teal-600 text-white">
                    <ArrowRight className="size-5" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-500">O que fazer agora</p>
                    <p className="mt-1 text-base font-semibold text-slate-950">{recommendedAction}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid gap-3">
              <div className="rounded-lg border border-amber-100 bg-white/80 p-4">
                <div className="flex items-center gap-2 text-amber-700">
                  <AlertTriangle className="size-4" />
                  <p className="text-sm font-semibold">Riscos operacionais</p>
                </div>
                <div className="mt-3 space-y-2">
                  {risks.length > 0 ? (
                    risks.slice(0, 4).map((risk) => <p key={risk} className="text-sm leading-5 text-slate-700">{risk}</p>)
                  ) : (
                    <p className="text-sm leading-5 text-slate-600">Nenhum gargalo crítico visível no momento.</p>
                  )}
                </div>
              </div>
              <div className="rounded-lg border border-emerald-100 bg-white/80 p-4">
                <div className="flex items-center gap-2 text-emerald-700">
                  <Sparkles className="size-4" />
                  <p className="text-sm font-semibold">Oportunidades da Semana</p>
                </div>
                <div className="mt-3 space-y-2">
                  {opportunities.slice(0, 3).map((opportunity) => <p key={opportunity} className="text-sm leading-5 text-slate-700">{opportunity}</p>)}
                  {opportunities.length === 0 ? <p className="text-sm leading-5 text-slate-600">Sem oportunidade automática com os dados atuais.</p> : null}
                </div>
              </div>
            </div>
          </div>
        </Card>

        <Card className="overflow-hidden">
          <CardHeader eyebrow="Ações rápidas" title="Mover a operação" detail="Atalhos para recepção, agenda e relacionamento." />
          <div className="grid gap-3 p-5">
            <QuickActionCard href="/agenda" label="Novo agendamento" detail="Abrir horário." icon={CalendarPlus2} tone="primary" />
            <QuickActionCard href="/agenda?status=PENDING" label="Confirmar consulta" detail="Ver pendências." icon={CheckCircle2} tone="success" />
            <QuickActionCard href="/clientes#novo-tutor-pet" label="Novo tutor + pet" detail="Entrada completa." icon={UserPlus2} tone="neutral" />
            <QuickActionCard href="/pets" label="Abrir prontuário" detail="Contexto clínico." icon={PawPrint} tone="neutral" />
            <QuickActionCard href="/whatsapp" label="Central de atendimento" detail="Responder tutores." icon={MessageCirclePlus} tone="success" />
          </div>
        </Card>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {decisionMetrics.map((metric) => (
          <OperationalCard key={metric.title} {...metric} />
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-[0.92fr_1.08fr]">
        <Card>
          <CardHeader eyebrow="Como está sua clínica hoje?" title={`${operationStatus} · ${operationScore}/100`} detail="Resumo por área para enxergar onde a rotina pede ação." />
          <div className="space-y-4 p-6">
            {healthItems.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.label} className="rounded-lg border border-slate-100 bg-slate-50/75 p-4">
                  <div className="mb-3 flex items-start justify-between gap-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-white text-[color:var(--color-primary)] ring-1 ring-slate-100">
                        <Icon className="size-5" />
                      </div>
                      <div>
                        <p className="font-semibold text-slate-950">{item.label}</p>
                        <p className="text-sm text-slate-500">{item.detail}</p>
                      </div>
                    </div>
                    <StatusBadge status={statusTone(item.status)} label={item.status} />
                  </div>
                  <ProgressBar value={item.score} />
                </div>
              );
            })}
          </div>
        </Card>

        <Card>
          <CardHeader eyebrow="Atividades Recentes" title="Movimentos da clínica" detail="Eventos mais recentes primeiro, juntando cadastros, agenda, vacinas e atendimento." />
          <div className="space-y-4 p-6">
            {feedEvents.length === 0 ? (
              <EmptyState title="Nenhum evento operacional recente." detail="Cadastros, confirmações, vacinas e mensagens aparecerão aqui conforme a rotina acontecer." />
            ) : (
              feedEvents.map((event) => {
                const Icon = event.icon;
                return (
                  <div key={event.id} className="grid grid-cols-[auto_1fr] gap-4 rounded-lg border border-slate-100 bg-white p-4 shadow-[0_10px_30px_rgba(15,23,42,0.035)]">
                    <div className="flex flex-col items-center gap-2">
                      <div className="grid size-10 place-items-center rounded-lg bg-slate-50 text-[color:var(--color-primary)] ring-1 ring-slate-100">
                        <Icon className="size-5" />
                      </div>
                      <span className="h-full w-px bg-slate-100" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-semibold text-slate-950">{event.title}</p>
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">{event.label}</span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-sm leading-5 text-slate-600">{event.detail}</p>
                      <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-slate-400">
                        <Clock3 className="size-3.5" />
                        {formatDateTime(event.date)}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Card>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.3fr_0.7fr]">
        <LiveAgenda appointments={liveAgenda} />
        <div className="space-y-6">
          <ConversationsPanel
            conversations={data.recentConversations.map((conversation) => ({
              id: conversation.id,
              contact: conversation.customer?.fullName ?? conversation.phone,
              pet: conversation.customer?.fullName ? "Tutor vinculado" : "Contato externo",
              preview: conversation.messages[0]?.content ?? "Sem mensagens recentes",
              time: formatDateTime(conversation.updatedAt),
              status: /urg|vomit|sangue|dor/i.test(conversation.messages[0]?.content ?? "") ? "urgencia" : conversation.assignedTo ? "humano" : "ia",
              unread: conversation.messages.filter((item) => item.direction === "INBOUND" && item.status !== "READ").length,
              nextAction: conversation.assignedTo ? "Continuar atendimento humano." : "Triar motivo e sugerir retorno seguro."
            }))}
          />
          <QueuePanel queues={queues} />
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader eyebrow="Vacinação" title="Vacinas próximas do vencimento" detail="Pets que podem receber lembrete para manter a prevenção em dia." />
          <div className="space-y-3 p-5">
            {vaccinesDueList.length === 0 ? (
              <EmptyState title="Nenhuma vacina próxima do vencimento." detail="Quando houver vacina prevista, pet, tutor e data aparecerão aqui." />
            ) : (
              vaccinesDueList.map((item) => (
                <div key={item.id} className="flex flex-col gap-4 rounded-lg border border-slate-100 bg-slate-50/80 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-semibold text-slate-950">{item.pet}</p>
                    <p className="mt-1 text-sm text-slate-500">Tutor: {item.tutor}</p>
                    <p className="text-sm text-slate-500">Data prevista: {item.date}</p>
                  </div>
                  <Link href="/whatsapp" className="inline-flex items-center justify-center rounded-lg bg-[color:var(--color-primary)] px-4 py-3 text-sm font-semibold text-white">
                    Enviar lembrete
                  </Link>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card>
          <CardHeader eyebrow="Retornos" title="Pets que precisam voltar" detail="Pets sem retorno recente para a equipe chamar o tutor e agendar." />
          <div className="space-y-3 p-5">
            {returnsToSchedule.length === 0 ? (
              <EmptyState title="Nenhum retorno pendente." detail="Os pets com última consulta antiga aparecerão aqui para agendamento." />
            ) : (
              returnsToSchedule.map((item) => (
                <div key={item.id} className="flex flex-col gap-4 rounded-lg border border-slate-100 bg-slate-50/80 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-semibold text-slate-950">{item.pet}</p>
                    <p className="mt-1 text-sm text-slate-500">Tutor: {item.tutor}</p>
                    <p className="text-sm text-slate-500">Última consulta: {item.lastConsultation}</p>
                  </div>
                  <Link href={`/agenda?prefillCustomerId=${item.customerId}&prefillPetId=${item.id}`} className="inline-flex items-center justify-center rounded-lg bg-slate-950 px-4 py-3 text-sm font-semibold text-white">
                    Agendar retorno
                  </Link>
                </div>
              ))
            )}
          </div>
        </Card>
      </section>

      <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <Card>
          <CardHeader eyebrow="Capacidade semanal" title="Volume por dia útil" detail="Distribuição recente para enxergar carga, picos e ociosidade." />
          <div className="p-6">
            <WeeklyChart
              data={data.weeklyByDay.map((item) => ({
                day: item.date.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", ""),
                value: item.count
              }))}
            />
          </div>
        </Card>

        <Card>
          <CardHeader eyebrow="Oportunidades da Semana" title="Próximos focos da equipe" detail="Sinais consolidados para transformar rotina em ação." />
          <div className="grid gap-4 p-6 md:grid-cols-2">
            {[
              {
                label: "Alerta de vacinação",
                value: vaccineDue > 0 ? `${vaccineDue} pets` : "Sem alerta",
                subtitle: vaccineDue > 0 ? "podem receber lembrete preventivo" : "nenhuma vacina vencendo nos próximos dados"
              },
              {
                label: "Pets que precisam voltar",
                value: returnWithoutSchedule > 0 ? `${returnWithoutSchedule} tutores` : "Coberta",
                subtitle: "continuidade clínica sem próximo agendamento"
              },
              {
                label: "Mensagens para responder",
                value: pendingMessages > 0 ? `${pendingMessages} pendentes` : "Fluxo limpo",
                subtitle: "mensagens que ainda pedem resposta"
              },
              {
                label: "Recursos automáticos",
                value: automationsPaused ? "Indisponíveis" : "Operando",
                subtitle: automationsPaused ? "mensagens ou lembretes aguardam configuração" : "mensagens e lembretes ativos"
              }
            ].map((item) => (
              <div key={item.label} className="rounded-lg border border-slate-100 bg-slate-50/75 p-5">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <p className="text-sm font-medium text-slate-500">{item.label}</p>
                  <Radar className="size-4 text-[color:var(--color-primary)]" />
                </div>
                <p className="text-3xl font-semibold tracking-tight text-slate-950">{item.value}</p>
                <p className="mt-2 text-sm leading-5 text-slate-500">{item.subtitle}</p>
              </div>
            ))}
          </div>
        </Card>
      </section>
    </PageShell>
  );
}
