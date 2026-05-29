export type MetricTone = "primary" | "success" | "warning" | "neutral";

export type DashboardMetric = {
  label: string;
  value: string;
  delta: string;
  detail: string;
  tone: MetricTone;
};

export type TimelineAppointment = {
  id: string;
  petName: string;
  tutorName: string;
  service: string;
  professional: string;
  time: string;
  endTime: string;
  status: "confirmado" | "em-andamento" | "atrasado" | "pendente";
  channel: "whatsapp" | "manual" | "ia";
  room: string;
  price: number;
};

export type ConversationItem = {
  id: string;
  contact: string;
  pet: string;
  preview: string;
  time: string;
  status: "ia" | "humano" | "urgencia";
  unread: number;
};

export type QueueStatus = {
  name: string;
  queued: number;
  processing: number;
  eta: string;
};

export type ServiceItem = {
  id: string;
  name: string;
  duration: string;
  price: string;
  professional: string;
  status: "Ativo" | "Pausado";
};

export type PetProfile = {
  id: string;
  name: string;
  species: string;
  breed: string;
  age: string;
  tutor: string;
  weight: string;
  allergies: string;
  vaccineStatus: string;
  nextVisit: string;
};

export type CustomerProfile = {
  id: string;
  name: string;
  phone: string;
  email: string;
  neighborhood: string;
  pets: number;
  lastVisit: string;
  status: "Ativo" | "Risco";
};

export type ProfessionalProfile = {
  id: string;
  name: string;
  role: string;
  specialty: string;
  availability: string;
  utilization: string;
  status: "Ativo" | "Ausente";
};

export type ReportItem = {
  label: string;
  value: string;
  subtitle: string;
};
