import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8).max(128)
});

export const registerSchema = z
  .object({
    fullName: z.string({ required_error: "Informe o nome do responsavel." }).trim().min(3, "Informe o nome do responsavel.").max(120),
    email: z.string({ required_error: "Informe um e-mail valido." }).trim().email("Informe um e-mail valido."),
    password: z.string({ required_error: "Informe uma senha." }).min(8, "A senha deve ter pelo menos 8 caracteres.").max(128),
    confirmPassword: z.string({ required_error: "Confirme a senha." }).min(8, "Confirme a senha."),
    workspaceName: z.string({ required_error: "Informe o nome da clinica." }).trim().min(2, "Informe o nome da clinica.").max(120),
    whatsappPhone: z
      .string()
      .trim()
      .max(32, "WhatsApp invalido.")
      .optional()
      .or(z.literal(""))
  })
  .superRefine((value, context) => {
    if (value.password !== value.confirmPassword) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "As senhas nao conferem.",
        path: ["confirmPassword"]
      });
    }
  });
