import { AppointmentStatus, ProfessionalStatus, ServiceStatus, UserRole } from "@prisma/client";

import { currencyBRL } from "@/lib/utils";

export function formatRole(role: UserRole) {
  switch (role) {
    case UserRole.ADMIN:
      return "Admin";
    case UserRole.ATTENDANT:
      return "Atendente";
    case UserRole.PROFESSIONAL:
      return "Profissional";
  }
}

export function formatServiceStatus(status: ServiceStatus) {
  switch (status) {
    case ServiceStatus.ACTIVE:
      return "Ativo";
    case ServiceStatus.PAUSED:
      return "Inativo";
    case ServiceStatus.ARCHIVED:
      return "Arquivado";
  }
}

export function formatProfessionalStatus(status: ProfessionalStatus) {
  switch (status) {
    case ProfessionalStatus.ACTIVE:
      return "Ativo";
    case ProfessionalStatus.OFFLINE:
      return "Offline";
    case ProfessionalStatus.VACATION:
      return "Ferias";
  }
}

export function formatAppointmentStatus(status: AppointmentStatus) {
  switch (status) {
    case AppointmentStatus.PENDING:
      return "Pendente";
    case AppointmentStatus.CONFIRMED:
      return "Confirmado";
    case AppointmentStatus.CHECKED_IN:
      return "Check-in";
    case AppointmentStatus.IN_PROGRESS:
      return "Em andamento";
    case AppointmentStatus.COMPLETED:
      return "Concluido";
    case AppointmentStatus.NO_SHOW:
      return "No-show";
    case AppointmentStatus.CANCELLED:
      return "Cancelado";
    case AppointmentStatus.RESCHEDULED:
      return "Reagendado";
  }
}

export function formatCurrencyCents(value: number) {
  return currencyBRL(value / 100);
}

export function formatDateTime(value: Date) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit"
  }).format(value);
}

export function formatDateOnly(value: Date) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  }).format(value);
}

export function formatPercent(value: number) {
  return `${value.toFixed(1).replace(".", ",")}%`;
}
