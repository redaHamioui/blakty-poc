/**
 * Standardized server AppError class and Express error-handler middleware.
 */
import type { NextFunction, Request, Response } from 'express';
import { logger } from '../security.ts';

export class AppError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(message: string, status = 400, code?: string) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
  }
}

export function appErrorHandler(
  err: Error & { status?: number; type?: string },
  req: Request & { requestId?: string },
  res: Response,
  _next: NextFunction
): void {
  if (err?.type === 'entity.too.large') {
    res.status(413).json({ error: 'Charge utile trop volumineuse.', requestId: req.requestId });
    return;
  }
  const status =
    err instanceof AppError
      ? err.status
      : typeof err?.status === 'number' && err.status >= 400 && err.status < 600
        ? err.status
        : 500;
  const isProd = process.env.NODE_ENV === 'production';
  logger.error({ requestId: req.requestId, status, err: err?.message }, 'unhandled_error');
  res.status(status).json({
    error: isProd && status >= 500 ? 'Erreur interne du serveur.' : err?.message || 'Erreur serveur.',
    requestId: req.requestId,
  });
}
