export class AppError extends Error {
  constructor(
    message: string,
    public readonly statusCode = 400,
    public readonly expose = true
  ) {
    super(message);
    this.name = "AppError";
  }
}

export function getErrorMessage(error: unknown) {
  if (error instanceof AppError && error.expose) return error.message;
  if (error instanceof Error && process.env.NODE_ENV !== "production") return error.message;
  return "Nao foi possivel concluir a operacao.";
}
