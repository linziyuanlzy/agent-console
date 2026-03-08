export class AppError extends Error {
  code: string;
  statusCode: number;

  constructor(code: string, message: string, statusCode = 400) {
    super(message);
    this.code = code;
    this.statusCode = statusCode;
  }
}

export function asAppError(err: unknown): AppError {
  if (err instanceof AppError) return err;
  if (err instanceof Error) {
    if (err.message.includes("confirm_token_invalid")) {
      return new AppError("confirm_token_invalid", "Confirm token is missing, invalid, or expired", 409);
    }
    if (err.message.includes("path_not_allowed")) {
      return new AppError("path_not_allowed", err.message, 403);
    }
    return new AppError("internal_error", err.message, 500);
  }
  return new AppError("internal_error", "Unknown error", 500);
}
