import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";

import { hashPassword } from "@/server/auth/password";
import { registerAccount } from "@/server/auth/session";
import { AppError } from "@/server/errors";
import { apiErrorResponse } from "@/server/http";
import { registerSchema } from "@/server/validation/auth";

export const runtime = "nodejs";

type RegisterFieldName =
  | "name"
  | "workspaceName"
  | "fullName"
  | "whatsappPhone"
  | "email"
  | "password"
  | "confirmPassword";

function validationResponse(error: ZodError) {
  const flattened = error.flatten().fieldErrors;

  return NextResponse.json(
    {
      error: "validation_error",
      message: "Revise os campos destacados e tente novamente.",
      fieldErrors: {
        workspaceName: flattened.workspaceName?.[0],
        fullName: flattened.fullName?.[0],
        whatsappPhone: flattened.whatsappPhone?.[0],
        email: flattened.email?.[0],
        password: flattened.password?.[0],
        confirmPassword: flattened.confirmPassword?.[0]
      } satisfies Partial<Record<RegisterFieldName, string | undefined>>
    },
    { status: 422 }
  );
}

function normalizeRegisterBody(body: unknown) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return body;
  }

  const input = body as Record<string, unknown>;
  const name = input.name;

  return {
    ...input,
    fullName: input.fullName ?? name,
    workspaceName: input.workspaceName ?? input.businessName ?? input.clinicName ?? name
  };
}

export async function POST(request: NextRequest) {
  try {
    const input = registerSchema.parse(normalizeRegisterBody(await request.json()));
    const passwordHash = await hashPassword(input.password);

    await registerAccount({
      workspaceName: input.workspaceName,
      fullName: input.fullName,
      whatsappPhone: input.whatsappPhone || undefined,
      email: input.email,
      passwordHash
    });

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    if (error instanceof ZodError) {
      return validationResponse(error);
    }

    if (error instanceof AppError && error.statusCode === 409) {
      return NextResponse.json(
        {
          error: "app_error",
          message: error.message,
          fieldErrors: { email: error.message } satisfies Partial<Record<RegisterFieldName, string>>
        },
        { status: 409 }
      );
    }

    return apiErrorResponse(error);
  }
}
