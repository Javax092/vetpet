"use server";

import { PetTimelineEventType, UserRole } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { z, ZodError } from "zod";

import { requireRole } from "@/server/auth/guards";
import { requireBusiness, requireUser } from "@/server/auth/session";
import { createPetTimelineEvent } from "@/server/data/pet-timeline";
import { getErrorMessage } from "@/server/errors";

type ActionState = { ok: boolean; message: string };

function value(formData: FormData, key: string) {
  return formData.get(key)?.toString() ?? "";
}

const noteSchema = z.object({
  petId: z.string().trim().min(1),
  title: z.string().trim().min(2, "Informe o titulo da observacao."),
  description: z.string().trim().optional(),
  type: z.nativeEnum(PetTimelineEventType).default(PetTimelineEventType.NOTE)
});

function actionError(error: unknown): ActionState {
  if (error instanceof ZodError) {
    return { ok: false, message: error.issues[0]?.message ?? "Revise os campos e tente novamente." };
  }
  return { ok: false, message: getErrorMessage(error) };
}

export async function addPetTimelineNote(_: ActionState, formData: FormData): Promise<ActionState> {
  try {
    await requireRole([UserRole.ADMIN, UserRole.ATTENDANT]);
    const [business, user] = await Promise.all([requireBusiness(), requireUser()]);
    const input = noteSchema.parse({
      petId: value(formData, "petId"),
      title: value(formData, "title"),
      description: value(formData, "description"),
      type: value(formData, "type") || PetTimelineEventType.NOTE
    });

    await createPetTimelineEvent({
      businessId: business.id,
      petId: input.petId,
      type: input.type,
      title: input.title,
      description: input.description,
      eventDate: new Date(),
      createdByUserId: user.id,
      metadata: { source: "manual-note" }
    });
    revalidatePath(`/pets/${input.petId}`);
    return { ok: true, message: "Observacao adicionada ao historico." };
  } catch (error) {
    return actionError(error);
  }
}
