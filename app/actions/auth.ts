"use server";

import { redirect } from "next/navigation";
import { ZodError } from "zod";

import { hashPassword } from "@/server/auth/password";
import { login as performLogin, logout as performLogout, registerAccount } from "@/server/auth/session";
import { AppError, getErrorMessage } from "@/server/errors";
import { loginSchema, registerSchema } from "@/server/validation/auth";

type RegisterActionState = {
  message: string;
  fieldErrors: Partial<Record<"workspaceName" | "fullName" | "whatsappPhone" | "email" | "password" | "confirmPassword", string>>;
};

export async function loginAction(formData: FormData) {
  let redirectTo = "/dashboard";

  try {
    const input = loginSchema.parse({
      email: formData.get("email"),
      password: formData.get("password")
    });
    const user = await performLogin(input.email, input.password);
    redirectTo = user.role === "PROFESSIONAL" ? "/agenda" : "/dashboard";
  } catch (error) {
    const message = getErrorMessage(error);
    redirect(`/login?error=${encodeURIComponent(message)}`);
  }

  redirect(redirectTo);
}

export async function logoutAction() {
  await performLogout();
  redirect("/login");
}

export async function registerUserAndWorkspace(
  _: RegisterActionState,
  formData: FormData
): Promise<RegisterActionState> {
  try {
    const input = registerSchema.parse({
      workspaceName: formData.get("workspaceName"),
      fullName: formData.get("fullName"),
      whatsappPhone: formData.get("whatsappPhone"),
      email: formData.get("email"),
      password: formData.get("password"),
      confirmPassword: formData.get("confirmPassword")
    });

    const passwordHash = await hashPassword(input.password);

    await registerAccount({
      workspaceName: input.workspaceName,
      fullName: input.fullName,
      whatsappPhone: input.whatsappPhone || undefined,
      email: input.email,
      passwordHash
    });
  } catch (error) {
    if (error instanceof ZodError) {
      const flattened = error.flatten().fieldErrors;
      return {
        message: "Revise os campos destacados e tente novamente.",
        fieldErrors: {
          workspaceName: flattened.workspaceName?.[0],
          fullName: flattened.fullName?.[0],
          whatsappPhone: flattened.whatsappPhone?.[0],
          email: flattened.email?.[0],
          password: flattened.password?.[0],
          confirmPassword: flattened.confirmPassword?.[0]
        }
      };
    }

    if (error instanceof AppError) {
      return {
        message: error.message,
        fieldErrors: error.statusCode === 409 ? { email: error.message } : {}
      };
    }

    return {
      message: getErrorMessage(error),
      fieldErrors: {}
    };
  }

  redirect("/onboarding");
}
