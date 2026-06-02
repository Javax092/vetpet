import {
  Banknote,
  CalendarRange,
  ChartSpline,
  ClipboardList,
  Repeat2,
  LayoutDashboard,
  MessageCircleMore,
  PawPrint,
  Syringe,
  Settings2,
  Stethoscope,
  UserRoundCog,
  UsersRound
} from "lucide-react";

export const navigation = [
  { label: "OPERACAO", items: [
    { id: "operation-dashboard", href: "/dashboard", label: "Painel da Clínica", icon: LayoutDashboard },
    { id: "operation-agenda", href: "/agenda", label: "Agenda", icon: CalendarRange },
    { id: "operation-return", href: "/retorno", label: "Retorno Automático", icon: Repeat2 },
    { id: "operation-services", href: "/servicos", label: "Atendimento", icon: ClipboardList },
    { id: "operation-whatsapp", href: "/whatsapp", label: "Central de Atendimento", icon: MessageCircleMore }
  ] },
  { label: "CLINICA", items: [
    { id: "clinic-customers", href: "/clientes", label: "Tutores", icon: UsersRound },
    { id: "clinic-pets", href: "/pets", label: "Pets", icon: PawPrint },
    { id: "clinic-records", href: "/pets#prontuarios", label: "Prontuarios", icon: Stethoscope },
    { id: "clinic-vaccination", href: "/configuracoes/lembretes", label: "Vacinacao", icon: Syringe }
  ] },
  { label: "EQUIPE", items: [
    { id: "team-professionals", href: "/profissionais", label: "Profissionais", icon: UserRoundCog },
    { id: "team-schedules", href: "/agenda#escalas", label: "Escalas", icon: CalendarRange }
  ] },
  { label: "GESTAO", items: [
    { id: "management-reports", href: "/relatorios", label: "Relatorios", icon: ChartSpline },
    { id: "management-finance", href: "/relatorios#financeiro", label: "Financeiro", icon: Banknote },
    { id: "management-settings", href: "/configuracoes", label: "Configuracoes", icon: Settings2 }
  ] }
];
