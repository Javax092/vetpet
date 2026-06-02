"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireRole } from "@/server/auth/guards";
import { requireBusiness, requireUser } from "@/server/auth/session";
import {
  markReturnCampaignScheduled,
  queueReturnCampaignForRetention,
  recalculateCustomerRetention
} from "@/server/data/retention";

function value(formData: FormData, key: string) {
  return formData.get(key)?.toString() ?? "";
}

async function requireRetentionBusiness() {
  await requireRole(["ADMIN", "ATTENDANT"]);
  const [business, user] = await Promise.all([requireBusiness(), requireUser()]);
  return { business, user };
}

export async function recalculateRetentionAction() {
  const { business } = await requireRetentionBusiness();
  await recalculateCustomerRetention(business.id);
  revalidatePath("/retorno");
}

export async function sendReturnWhatsAppAction(formData: FormData) {
  const { business, user } = await requireRetentionBusiness();
  await queueReturnCampaignForRetention(business.id, value(formData, "retentionId"), user.fullName);
  revalidatePath("/retorno");
}

export async function createReturnCampaignAction(formData: FormData) {
  const { business, user } = await requireRetentionBusiness();
  await queueReturnCampaignForRetention(business.id, value(formData, "retentionId"), user.fullName);
  revalidatePath("/retorno");
}

export async function scheduleReturnAction(formData: FormData) {
  const { business } = await requireRetentionBusiness();
  const retentionId = value(formData, "retentionId");
  await markReturnCampaignScheduled(business.id, retentionId);
  revalidatePath("/retorno");
  redirect(`/agenda?prefillCustomerId=${value(formData, "customerId")}&prefillPetId=${value(formData, "petId")}`);
}
