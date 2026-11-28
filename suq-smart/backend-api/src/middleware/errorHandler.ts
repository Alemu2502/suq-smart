import type { ErrorHandler, NotFoundHandler } from 'hono';
import { ZodError } from 'zod';
import type { AppEnv } from '../types/env';

export class AppError extends Error {
  public readonly statusCode: 400 | 401 | 403 | 404 | 409 | 429 | 500 | 503;
  public readonly code: string;

  constructor(
    statusCode: 400 | 401 | 403 | 404 | 409 | 429 | 500 | 503,
    code: string,
    message: string
  ) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

export const notFoundHandler: NotFoundHandler<AppEnv> = (c) => {
  return c.json(
    { status: 'error', code: 'NOT_FOUND', message: 'Route not found' },
    404
  );
};

export const errorHandler: ErrorHandler<AppEnv> = (err, c) => {
  if (err instanceof ZodError) {
    return c.json(
      {
        status: 'error',
        code: 'VALIDATION_ERROR',
        message: 'Invalid request payload',
        issues: err.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      },
      400
    );
  }

  if (err instanceof AppError) {
    return c.json(
      { status: 'error', code: err.code, message: err.message },
      err.statusCode
    );
  }

  console.error('Unhandled API error:', err);
  return c.json(
    { status: 'error', code: 'INTERNAL_ERROR', message: 'Internal server error' },
    500
  );
};
