import type {
  ConversationItem,
  CustomerProfile,
  DashboardMetric,
  PetProfile,
  ProfessionalProfile,
  QueueStatus,
  ReportItem,
  ServiceItem,
  TimelineAppointment
} from "@/lib/types";

export const dashboardMetrics: DashboardMetric[] = [
  {
    label: "Agendamentos hoje",
    value: "48",
    delta: "+12%",
    detail: "9 encaixes criados pela IA",
    tone: "primary"
  },
  {
    label: "Taxa de comparecimento",
    value: "93,4%",
    delta: "+4,1%",
    detail: "acima da meta semanal",
    tone: "success"
  },
  {
    label: "Receita estimada",
    value: "R$ 8.760",
    delta: "+18%",
    detail: "ticket medio de R$ 182",
    tone: "primary"
  },
  {
    label: "Mensagens WhatsApp",
    value: "286",
    delta: "17 pendentes",
    detail: "95% entregues em ate 2 min",
    tone: "neutral"
  },
  {
    label: "Pets em atraso",
    value: "14",
    delta: "-3",
    detail: "vacinas e retornos criticos",
    tone: "warning"
  },
  {
    label: "Lembretes enviados",
    value: "132",
    delta: "98,7%",
    detail: "confirmacoes automaticas",
    tone: "success"
  }
];

export const timelineAppointments: TimelineAppointment[] = [
  {
    id: "apt-01",
    petName: "Luna",
    tutorName: "Marina Costa",
    service: "Consulta dermatologica",
    professional: "Dra. Helena Torres",
    time: "08:30",
    endTime: "09:10",
    status: "confirmado",
    channel: "ia",
    room: "Consultorio 2",
    price: 220
  },
  {
    id: "apt-02",
    petName: "Theo",
    tutorName: "Guilherme Prado",
    service: "Banho + tosa higienica",
    professional: "Caio Moura",
    time: "09:00",
    endTime: "10:20",
    status: "em-andamento",
    channel: "whatsapp",
    room: "Centro estetico",
    price: 140
  },
  {
    id: "apt-03",
    petName: "Amora",
    tutorName: "Patricia Lemos",
    service: "Vacina V10",
    professional: "Dr. Lucas Freire",
    time: "10:15",
    endTime: "10:35",
    status: "pendente",
    channel: "manual",
    room: "Sala de vacinas",
    price: 125
  },
  {
    id: "apt-04",
    petName: "Nino",
    tutorName: "Ricardo Azevedo",
    service: "Retorno ortopedico",
    professional: "Dra. Helena Torres",
    time: "11:40",
    endTime: "12:10",
    status: "atrasado",
    channel: "ia",
    room: "Consultorio 1",
    price: 180
  }
];

export const queueOverview: QueueStatus[] = [
  { name: "Mensagens", queued: 17, processing: 4, eta: "03 min" },
  { name: "IA", queued: 6, processing: 2, eta: "01 min" },
  { name: "Lembretes", queued: 24, processing: 3, eta: "09 min" }
];

export const conversations: ConversationItem[] = [
  {
    id: "conv-1",
    contact: "Marina Costa",
    pet: "Luna",
    preview: "Consegue antecipar a consulta para depois das 17h?",
    time: "09:12",
    status: "ia",
    unread: 2
  },
  {
    id: "conv-2",
    contact: "Carlos Mota",
    pet: "Bidu",
    preview: "Ele parou de comer desde ontem e esta vomitando.",
    time: "09:08",
    status: "urgencia",
    unread: 1
  },
  {
    id: "conv-3",
    contact: "Fernanda Alves",
    pet: "Maya",
    preview: "Obrigada, confirmo o banho sabado as 10h.",
    time: "08:45",
    status: "humano",
    unread: 0
  }
];

export const services: ServiceItem[] = [
  { id: "srv-1", name: "Consulta clinica", duration: "40 min", price: "R$ 190", professional: "Equipe medica", status: "Ativo" },
  { id: "srv-2", name: "Banho premium", duration: "70 min", price: "R$ 110", professional: "Estetica pet", status: "Ativo" },
  { id: "srv-3", name: "Cirurgia eletiva", duration: "180 min", price: "R$ 1.250", professional: "Centro cirurgico", status: "Pausado" },
  { id: "srv-4", name: "Vacina antirrabica", duration: "20 min", price: "R$ 95", professional: "Imunizacao", status: "Ativo" }
];

export const pets: PetProfile[] = [
  {
    id: "pet-1",
    name: "Luna",
    species: "Canina",
    breed: "Shih-tzu",
    age: "4 anos",
    tutor: "Marina Costa",
    weight: "6,2 kg",
    allergies: "Proteina bovina",
    vaccineStatus: "Reforco em 18 dias",
    nextVisit: "Hoje, 08:30"
  },
  {
    id: "pet-2",
    name: "Nino",
    species: "Felina",
    breed: "Siamese",
    age: "2 anos",
    tutor: "Ricardo Azevedo",
    weight: "4,8 kg",
    allergies: "Sem registro",
    vaccineStatus: "OK",
    nextVisit: "Hoje, 11:40"
  },
  {
    id: "pet-3",
    name: "Maya",
    species: "Canina",
    breed: "Golden Retriever",
    age: "7 anos",
    tutor: "Fernanda Alves",
    weight: "28,4 kg",
    allergies: "Antibiotico penicilinico",
    vaccineStatus: "Retorno cardiologico",
    nextVisit: "28 mai, 16:00"
  }
];

export const customers: CustomerProfile[] = [
  {
    id: "cus-1",
    name: "Marina Costa",
    phone: "+55 92 99991-8821",
    email: "marina@exemplo.com",
    neighborhood: "Adrianopolis",
    pets: 2,
    lastVisit: "Hoje",
    status: "Ativo"
  },
  {
    id: "cus-2",
    name: "Ricardo Azevedo",
    phone: "+55 92 99902-1122",
    email: "ricardo@exemplo.com",
    neighborhood: "Vieiralves",
    pets: 1,
    lastVisit: "12 mai",
    status: "Ativo"
  },
  {
    id: "cus-3",
    name: "Carlos Mota",
    phone: "+55 92 99955-6621",
    email: "carlos@exemplo.com",
    neighborhood: "Ponta Negra",
    pets: 1,
    lastVisit: "03 abr",
    status: "Risco"
  }
];

export const professionals: ProfessionalProfile[] = [
  {
    id: "pro-1",
    name: "Dra. Helena Torres",
    role: "Veterinaria",
    specialty: "Dermatologia",
    availability: "08:00 - 17:00",
    utilization: "88%",
    status: "Ativo"
  },
  {
    id: "pro-2",
    name: "Dr. Lucas Freire",
    role: "Veterinario",
    specialty: "Clinica geral",
    availability: "09:00 - 19:00",
    utilization: "74%",
    status: "Ativo"
  },
  {
    id: "pro-3",
    name: "Caio Moura",
    role: "Banho e tosa",
    specialty: "Estetica premium",
    availability: "08:00 - 18:00",
    utilization: "91%",
    status: "Ativo"
  }
];

export const reports: ReportItem[] = [
  { label: "Faturamento do mes", value: "R$ 186.420", subtitle: "11,8% acima do mes anterior" },
  { label: "Taxa de retorno", value: "68%", subtitle: "retornos realizados em ate 45 dias" },
  { label: "No-show", value: "4,9%", subtitle: "queda sustentada apos automacoes" },
  { label: "Campanhas ativas", value: "6", subtitle: "vacina, aniversario e pos-consulta" }
];

export const weeklyLoad = [
  { day: "Seg", value: 52 },
  { day: "Ter", value: 68 },
  { day: "Qua", value: 74 },
  { day: "Qui", value: 81 },
  { day: "Sex", value: 77 },
  { day: "Sab", value: 64 }
];

export const agendaColumns: Array<{
  time: string;
  slots: Array<{
    title: string;
    owner: string;
    variant: "primary" | "success" | "neutral" | "warning";
  }>;
}> = [
  { time: "08:00", slots: [{ title: "Consulta", owner: "Luna", variant: "primary" }, { title: "Banho", owner: "Theo", variant: "success" }] },
  { time: "10:00", slots: [{ title: "Vacina", owner: "Amora", variant: "neutral" }] },
  { time: "12:00", slots: [] },
  { time: "14:00", slots: [{ title: "Retorno", owner: "Nino", variant: "warning" }] },
  { time: "16:00", slots: [{ title: "Hotel check-in", owner: "Maya", variant: "primary" }] }
];
