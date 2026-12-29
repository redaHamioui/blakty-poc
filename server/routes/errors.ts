/**
 * Client-side error telemetry endpoint (POST /api/errors), rate-limited and sanitized.
 */
import type { Express } from 'express';
import { rateLimit } from 'express-rate-limit';
import { logger } from '../security.ts';

export function sanitizeClientErrorPayload(raw: unknown): {
  message: string;
  stack?: string;
  route: string;
} {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const message = String(obj.message ?? 'Unknown client error').slice(0, 500);
  const stack = typeof obj.stack === 'string' ? obj.stack.slice(0, 2000) : undefined;
  const route = String(obj.route ?? '/').slice(0, 200);
  return { message, stack, route };
}

export function mountClientErrorsRoute(app: Express): void {
  const errorTelemetryLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Trop de rapports d’erreur client.' },
  });

  app.post('/api/errors', errorTelemetryLimiter, (req, res) => {
    const sanitized = sanitizeClientErrorPayload(req.body);
    logger.warn(
      {
        clientError: sanitized,
        requestId: (req as { requestId?: string }).requestId,
      },
      'client_error_report'
    );
    res.status(204).end();
  });
}
