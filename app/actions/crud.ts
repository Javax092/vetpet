"use server";

import { AppointmentStatus, ServiceStatus, UserRole } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ZodError } from "zod";

import { requireBusiness, requireUser } from "@/server/auth/session";
import {
  createTutorWithPetRecord,
  archiveService,
  deactivateCustomer,
  deletePet,
  disableProfessional,
  saveAppointment,
  saveCustomer,
  savePet,
  saveProfessional,
  saveService,
  setServiceStatus,
  setAppointmentStatus
} from "@/server/data/crud";
import { saveReminderSettings } from "@/server/data/reminders";
import { getErrorMessage } from "@/server/errors";
import {
  runWhatsAppConnectionTest,
  saveWhatsAppConfig,
  sendWhatsAppTestMessage
} from "@/server/data/whatsapp";
import { tutorPetRedirectStatus } from "@/server/validation/tutor-pet";

function value(formData: FormData, key: string) {
  return formData.get(key)?.toString() ?? "";
}

async function withBusiness<T>(fn: (businessId: string) => Promise<T>, allowedRoles?: UserRole[]) {
  const user = await requireUser();
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return { ok: false, message: "Voce nao tem permissao para executar esta acao." } as T;
  }
  const business = await requireBusiness();
  return fn(business.id);
}

function refresh(paths: string[]) {
  for (const path of paths) revalidatePath(path);
}

function actionErrorMessage(error: unknown) {
  if (error instanceof ZodError) {
    const firstIssue = error.issues[0];
    return firstIssue?.message ?? "Revise os campos do formulario e tente novamente.";
  }

  return getErrorMessage(error);
}

export async function createTutorWithPet(formData: FormData): Promise<{ ok: boolean; message: string }> {
  return withBusiness(async (businessId) => {
    let result: Awaited<ReturnType<typeof createTutorWithPetRecord>>;

    try {
      result = await createTutorWithPetRecord(businessId, {
        customer: {
          fullName: value(formData, "fullName"),
          phone: value(formData, "phone"),
          email: value(formData, "email"),
          notes: value(formData, "notes"),
          address: value(formData, "address"),
          city: value(formData, "city"),
          state: value(formData, "state")
        },
        pet: {
          name: value(formData, "name"),
          species: value(formData, "species"),
          breed: value(formData, "breed"),
          ageYears: value(formData, "ageYears"),
          weightKg: value(formData, "weightKg"),
          sex: value(formData, "sex"),
          medicalNotes: value(formData, "medicalNotes"),
          allergies: value(formData, "allergies"),
          vaccines: value(formData, "vaccines")
        },
        appointment: {
          serviceId: value(formData, "serviceId"),
          professionalId: value(formData, "professionalId"),
          date: value(formData, "appointmentDate"),
          time: value(formData, "appointmentTime"),
          notes: value(formData, "appointmentNotes"),
          status: AppointmentStatus.CONFIRMED
        },
        nextStep: value(formData, "nextStep") || "save",
        redirectDate: value(formData, "redirectDate"),
        redirectTime: value(formData, "redirectTime")
      });
    } catch (error) {
      return { ok: false, message: actionErrorMessage(error) };
    }

    refresh(["/clientes", "/pets", "/dashboard", "/agenda"]);

    if (result.nextStep === "open_agenda") {
      const params = new URLSearchParams({
        prefillCustomerId: result.customer.id,
        prefillPetId: result.pet.id,
        prefillStatus: tutorPetRedirectStatus[result.nextStep],
        prefillDate: result.redirectDate || new Date().toISOString().slice(0, 10),
        prefillTime: result.redirectTime || "09:00"
      });
      redirect(`/agenda?${params.toString()}`);
    }

    if (result.appointment) {
      return { ok: true, message: "Tutor, pet e atendimento criados com sucesso." };
    }

    return { ok: true, message: "Tutor e pet cadastrados com sucesso." };
  }, [UserRole.ADMIN, UserRole.ATTENDANT]);
}

export async function upsertCustomerAction(formData: FormData) {
  return withBusiness(async (businessId) => {
    try {
      await saveCustomer(
        businessId,
        {
          fullName: value(formData, "fullName"),
          phone: value(formData, "phone"),
          email: value(formData, "email"),
          notes: value(formData, "notes"),
          address: value(formData, "address"),
          city: value(formData, "city"),
          state: value(formData, "state")
        },
        value(formData, "id") || undefined
      );
      refresh(["/clientes", "/dashboard"]);
      return { ok: true, message: "Cliente salvo." };
    } catch (error) {
      return { ok: false, message: actionErrorMessage(error) };
    }
  }, [UserRole.ADMIN, UserRole.ATTENDANT]);
}

export async function deactivateCustomerAction(formData: FormData) {
  return withBusiness(async (businessId) => {
    try {
      await deactivateCustomer(businessId, value(formData, "id"));
      refresh(["/clientes", "/dashboard"]);
      return { ok: true, message: "Cliente desativado." };
    } catch (error) {
      return { ok: false, message: actionErrorMessage(error) };
    }
  }, [UserRole.ADMIN, UserRole.ATTENDANT]);
}

export async function deactivateCustomerSubmit(formData: FormData) {
  await deactivateCustomerAction(formData);
}

export async function upsertPetAction(formData: FormData) {
  return withBusiness(async (businessId) => {
    try {
      await savePet(
        businessId,
        {
          customerId: value(formData, "customerId"),
          name: value(formData, "name"),
          species: value(formData, "species"),
          breed: value(formData, "breed"),
          ageYears: value(formData, "ageYears"),
          weightKg: value(formData, "weightKg"),
          sex: value(formData, "sex"),
          medicalNotes: value(formData, "medicalNotes"),
          allergies: value(formData, "allergies"),
          vaccines: value(formData, "vaccines"),
          photoUrl: value(formData, "photoUrl")
        },
        value(formData, "id") || undefined
      );
      refresh(["/pets", "/dashboard", "/agenda"]);
      return { ok: true, message: "Pet salvo." };
    } catch (error) {
      return { ok: false, message: actionErrorMessage(error) };
    }
  }, [UserRole.ADMIN, UserRole.ATTENDANT]);
}

export async function deletePetAction(formData: FormData) {
  return withBusiness(async (businessId) => {
    try {
      await deletePet(businessId, value(formData, "id"));
      refresh(["/pets", "/dashboard"]);
      return { ok: true, message: "Pet removido." };
    } catch (error) {
      return { ok: false, message: actionErrorMessage(error) };
    }
  }, [UserRole.ADMIN, UserRole.ATTENDANT]);
}

export async function deletePetSubmit(formData: FormData) {
  await deletePetAction(formData);
}

export async function upsertProfessionalAction(formData: FormData) {
  return withBusiness(async (businessId) => {
    try {
      await saveProfessional(
        businessId,
        {
          fullName: value(formData, "fullName"),
          role: value(formData, "role"),
          specialty: value(formData, "specialty"),
          avatarUrl: value(formData, "avatarUrl"),
          status: value(formData, "status"),
          schedule: value(formData, "schedule"),
          availability: value(formData, "availability")
        },
        value(formData, "id") || undefined
      );
      refresh(["/profissionais", "/agenda", "/dashboard"]);
      return { ok: true, message: "Profissional salvo." };
    } catch (error) {
      return { ok: false, message: actionErrorMessage(error) };
    }
  }, [UserRole.ADMIN]);
}

export async function disableProfessionalAction(formData: FormData) {
  return withBusiness(async (businessId) => {
    try {
      await disableProfessional(businessId, value(formData, "id"));
      refresh(["/profissionais", "/agenda"]);
      return { ok: true, message: "Profissional desativado." };
    } catch (error) {
      return { ok: false, message: actionErrorMessage(error) };
    }
  }, [UserRole.ADMIN]);
}

export async function disableProfessionalSubmit(formData: FormData) {
  await disableProfessionalAction(formData);
}

export async function upsertServiceAction(formData: FormData) {
  return withBusiness(async (businessId) => {
    try {
      await saveService(
        businessId,
        {
          professionalId: value(formData, "professionalId"),
          name: value(formData, "name"),
          category: value(formData, "category"),
          description: value(formData, "description"),
          durationMinutes: value(formData, "durationMinutes"),
          priceCents: value(formData, "priceCents"),
          status: value(formData, "status")
        },
        value(formData, "id") || undefined
      );
      refresh(["/servicos", "/profissionais", "/agenda", "/dashboard"]);
      return { ok: true, message: "Servico salvo." };
    } catch (error) {
      return { ok: false, message: actionErrorMessage(error) };
    }
  }, [UserRole.ADMIN]);
}

export async function toggleServiceStatusAction(formData: FormData) {
  return withBusiness(async (businessId) => {
    try {
      const currentStatus = value(formData, "currentStatus");
      const nextStatus = currentStatus === ServiceStatus.ACTIVE ? ServiceStatus.PAUSED : ServiceStatus.ACTIVE;
      await setServiceStatus(businessId, value(formData, "id"), nextStatus);
      refresh(["/servicos", "/profissionais", "/agenda", "/dashboard"]);
      return { ok: true, message: nextStatus === ServiceStatus.ACTIVE ? "Servico ativado." : "Servico desativado." };
    } catch (error) {
      return { ok: false, message: actionErrorMessage(error) };
    }
  }, [UserRole.ADMIN]);
}

export async function toggleServiceStatusSubmit(formData: FormData) {
  await toggleServiceStatusAction(formData);
}

export async function archiveServiceAction(formData: FormData) {
  return withBusiness(async (businessId) => {
    try {
      await archiveService(businessId, value(formData, "id"));
      refresh(["/servicos", "/profissionais", "/agenda", "/dashboard"]);
      return { ok: true, message: "Servico removido do catalogo." };
    } catch (error) {
      return { ok: false, message: actionErrorMessage(error) };
    }
  }, [UserRole.ADMIN]);
}

export async function archiveServiceSubmit(formData: FormData) {
  await archiveServiceAction(formData);
}

export async function upsertAppointmentAction(formData: FormData) {
  return withBusiness(async (businessId) => {
    try {
      await saveAppointment(
        businessId,
        {
          customerId: value(formData, "customerId"),
          petId: value(formData, "petId"),
          professionalId: value(formData, "professionalId"),
          serviceId: value(formData, "serviceId"),
          startsAt: new Date(`${value(formData, "date")}T${value(formData, "time")}:00`).toISOString(),
          status: value(formData, "status"),
          notes: value(formData, "notes"),
          source: "dashboard"
        },
        value(formData, "id") || undefined
      );
      refresh(["/agenda", "/dashboard", "/pets", "/clientes"]);
      return { ok: true, message: "Agendamento salvo." };
    } catch (error) {
      return { ok: false, message: actionErrorMessage(error) };
    }
  }, [UserRole.ADMIN, UserRole.ATTENDANT]);
}

export async function setAppointmentStatusAction(formData: FormData) {
  return withBusiness(async (businessId) => {
    try {
      await setAppointmentStatus(
        businessId,
        value(formData, "id"),
        value(formData, "status") as AppointmentStatus
      );
      refresh(["/agenda", "/dashboard"]);
      return { ok: true, message: "Status atualizado." };
    } catch (error) {
      return { ok: false, message: actionErrorMessage(error) };
    }
  }, [UserRole.ADMIN, UserRole.ATTENDANT]);
}

export async function setAppointmentStatusSubmit(formData: FormData) {
  await setAppointmentStatusAction(formData);
}

export async function saveWhatsAppConfigAction(formData: FormData) {
  return withBusiness(async (businessId) => {
    try {
      await saveWhatsAppConfig(businessId, {
        clinicPhone: value(formData, "clinicPhone"),
        phoneNumberId: value(formData, "phoneNumberId"),
        accessToken: value(formData, "accessToken"),
        verifyToken: value(formData, "verifyToken"),
        appSecret: value(formData, "appSecret")
      });
      refresh(["/whatsapp", "/configuracoes", "/configuracoes/whatsapp", "/dashboard"]);
      return { ok: true, message: "Configuracao salva." };
    } catch (error) {
      return { ok: false, message: actionErrorMessage(error) };
    }
  }, [UserRole.ADMIN]);
}

export async function testWhatsAppConnectionAction(_formData: FormData) {
  return withBusiness(async (businessId) => {
    try {
      await runWhatsAppConnectionTest(businessId);
      refresh(["/whatsapp", "/configuracoes", "/configuracoes/whatsapp"]);
      return { ok: true, message: "Conexao validada com sucesso." };
    } catch (error) {
      return { ok: false, message: actionErrorMessage(error) };
    }
  }, [UserRole.ADMIN]);
}

export async function sendWhatsAppTestMessageAction(formData: FormData) {
  return withBusiness(async (businessId) => {
    try {
      await sendWhatsAppTestMessage(businessId, {
        to: value(formData, "to"),
        body: value(formData, "body")
      });
      refresh(["/whatsapp"]);
      return { ok: true, message: "Mensagem de teste enviada." };
    } catch (error) {
      return { ok: false, message: actionErrorMessage(error) };
    }
  }, [UserRole.ADMIN]);
}

export async function saveReminderSettingsAction(formData: FormData) {
  return withBusiness(async (businessId) => {
    try {
      await saveReminderSettings(businessId, {
        automationEnabled: value(formData, "automationEnabled") === "on",
        reminder24hEnabled: value(formData, "reminder24hEnabled") === "on",
        reminder2hEnabled: value(formData, "reminder2hEnabled") === "on",
        template24h: value(formData, "template24h"),
        template2h: value(formData, "template2h"),
        minimumSendTime: value(formData, "minimumSendTime")
      });
      refresh(["/configuracoes", "/configuracoes/lembretes", "/dashboard", "/agenda"]);
      return { ok: true, message: "Configuracao de lembretes salva." };
    } catch (error) {
      return { ok: false, message: actionErrorMessage(error) };
    }
  }, [UserRole.ADMIN]);
}
