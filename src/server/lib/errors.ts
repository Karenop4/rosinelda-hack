import { NextResponse } from 'next/server';
import { ZodError } from 'zod';

export class AppError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export function httpError(
  status: number,
  code: string,
  message: string,
  details?: unknown,
) {
  return NextResponse.json(
    {
      error: {
        code,
        message,
        ...(details !== undefined ? { details } : {}),
      },
    },
    { status },
  );
}

export function handleApiError(error: unknown) {
  if (error instanceof AppError) {
    return httpError(error.status, error.code, error.message, error.details);
  }
  if (error instanceof ZodError) {
    return httpError(
      400,
      'VALIDATION_ERROR',
      'Los datos enviados no son válidos.',
      error.flatten(),
    );
  }
  console.error('[API Error]', error);
  return httpError(
    500,
    'INTERNAL_ERROR',
    'Ocurrió un error interno en el servidor.',
  );
}
