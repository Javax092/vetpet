"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { UserRole } from "@prisma/client";
import { z, ZodError } from "zod";

import {
  completeOnboarding,
  saveAndTestOnboardingWhatsApp,
  saveOnboardingClinic,
  saveOnboardingFirstAppointment,
  saveOnboardingProfessional,
  saveOnboardingServices,
  skipOnboardingWhatsApp
} from "@/server/data/onboarding";
import { requireRole } from "@/server/auth/guards";
import { requireBusiness } from "@/server/auth/session";
import { getErrorMessage } from "@/server/errors";

type ActionState = { ok: boolean; message: string };

function value(formData: FormData, key: string) {
  return formData.get(key)?.toString() ?? "";
}

function values(formData: FormData, key: string) {
  return formData.getAll(key).map((item) => item.toString());
}

function errorState(error: unknown): ActionState {
  if (error instanceof ZodError) {
    return { ok: false, message: error.issues[0]?.message ?? "Revise os campos e tente novamente." };
  }
  return { ok: false, message: getErrorMessage(error) };
}

async function getAdminBusinessId() {
  console.time("onboarding:auth");
  await requireRole([UserRole.ADMIN]);
  const business = await requireBusiness();
  console.timeEnd("onboarding:auth");
  return business.id;
}

const clinicSchema = z.object({
  name: z.string().trim().min(2, "Informe o nome da clinica."),
  phone: z.string().trim().optional(),
  whatsappPhone: z.string().trim().optional(),
  address: z.string().trim().optional(),
  logoUrl: z.string().trim().optional()
});

const professionalSchema = z.object({
  fullName: z.string().trim().min(2, "Informe o nome do profissional."),
  role: z.nativeEnum(UserRole),
  specialty: z.string().trim().optional(),
  schedule: z.string().trim().optional(),
  availability: z.string().trim().optional()
});

const servicesSchema = z.object({
  selectedDefaults: z.array(z.string()),
  customName: z.string().trim().optional(),
  customCategory: z.string().trim().optional(),
  customDurationMinutes: z.string().trim().optional(),
  customPrice: z.string().trim().optional()
});

const whatsappSchema = z.object({
  clinicPhone: z.string().trim().min(8, "Informe o WhatsApp da clinica."),
  phoneNumberId: z.string().trim().min(5, "Informe o Phone Number ID."),
  accessToken: z.string().trim().min(20, "Informe o Access Token completo."),
  verifyToken: z.string().trim().min(8, "Informe o Verify Token."),
  appSecret: z.string().trim().optional()
});

const appointmentSchema = z.object({
  customerName: z.string().trim().min(2, "Informe o nome do cliente."),
  customerPhone: z.string().trim().min(8, "Informe o telefone do cliente."),
  petName: z.string().trim().min(1, "Informe o nome do pet."),
  species: z.string().trim().min(2, "Informe a especie do pet."),
  serviceId: z.string().trim().min(1, "Selecione um servico."),
  professionalId: z.string().trim().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Informe a data do agendamento."),
  time: z.string().regex(/^\d{2}:\d{2}$/, "Informe o horario do agendamento.")
});

export async function saveClinicStep(_: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const businessId = await getAdminBusinessId();
    await saveOnboardingClinic(businessId, clinicSchema.parse({
      name: value(formData, "name"),
      phone: value(formData, "phone"),
      whatsappPhone: value(formData, "whatsappPhone"),
      address: value(formData, "address"),
      logoUrl: value(formData, "logoUrl")
    }));
    revalidatePath("/onboarding");
    redirect("/onboarding?step=2");
  } catch (error) {
    return errorState(error);
  }
}

export async function saveProfessionalStep(_: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const businessId = await getAdminBusinessId();
    await saveOnboardingProfessional(businessId, professionalSchema.parse({
      fullName: value(formData, "fullName"),
      role: value(formData, "role"),
      specialty: value(formData, "specialty"),
      schedule: value(formData, "schedule"),
      availability: value(formData, "availability")
    }));
    revalidatePath("/onboarding");
    redirect("/onboarding?step=3");
  } catch (error) {
    return errorState(error);
  }
}

export async function saveServicesStep(_: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const businessId = await getAdminBusinessId();
    await saveOnboardingServices(businessId, servicesSchema.parse({
      selectedDefaults: values(formData, "selectedDefaults"),
      customName: value(formData, "customName"),
      customCategory: value(formData, "customCategory"),
      customDurationMinutes: value(formData, "customDurationMinutes"),
      customPrice: value(formData, "customPrice")
    }));
    revalidatePath("/onboarding");
    redirect("/onboarding?step=4");
  } catch (error) {
    return errorState(error);
  }
}

export async function saveWhatsAppStep(_: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const businessId = await getAdminBusinessId();
    await saveAndTestOnboardingWhatsApp(businessId, whatsappSchema.parse({
      clinicPhone: value(formData, "clinicPhone"),
      phoneNumberId: value(formData, "phoneNumberId"),
      accessToken: value(formData, "accessToken"),
      verifyToken: value(formData, "verifyToken"),
      appSecret: value(formData, "appSecret")
    }));
    revalidatePath("/onboarding");
    redirect("/onboarding?step=5");
  } catch (error) {
    return errorState(error);
  }
}

export async function skipWhatsAppStep() {
  console.time("onboarding:skipWhatsApp:total");
  const businessId = await getAdminBusinessId();
  await skipOnboardingWhatsApp(businessId);
  console.timeEnd("onboarding:skipWhatsApp:total");
  console.time("onboarding:skipWhatsApp:redirect");
  console.timeEnd("onboarding:skipWhatsApp:redirect");
  redirect("/onboarding?step=5");
}

export async function saveFirstAppointmentStep(_: ActionState, formData: FormData): Promise<ActionState> {
  let totalTimerOpen = false;
  try {
    console.time("onboarding:firstAppointment:total");
    totalTimerOpen = true;
    const businessId = await getAdminBusinessId();
    console.time("onboarding:firstAppointment:zod");
    const input = appointmentSchema.parse({
      customerName: value(formData, "customerName"),
      customerPhone: value(formData, "customerPhone"),
      petName: value(formData, "petName"),
      species: value(formData, "species"),
      serviceId: value(formData, "serviceId"),
      professionalId: value(formData, "professionalId"),
      date: value(formData, "date"),
      time: value(formData, "time")
    });
    console.timeEnd("onboarding:firstAppointment:zod");
    await saveOnboardingFirstAppointment(businessId, input);
    console.timeEnd("onboarding:firstAppointment:total");
    totalTimerOpen = false;
    console.time("onboarding:firstAppointment:redirect");
    console.timeEnd("onboarding:firstAppointment:redirect");
    redirect("/onboarding?step=6");
  } catch (error) {
    if (totalTimerOpen) {
      console.timeEnd("onboarding:firstAppointment:total");
    }
    return errorState(error);
  }
}

export async function finishOnboarding() {
  const businessId = await getAdminBusinessId();
  await completeOnboarding(businessId);
  revalidatePath("/dashboard");
  redirect("/dashboard");
}
