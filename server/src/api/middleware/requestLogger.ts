import { randomUUID } from 'node:crypto';
import { Request, Response, NextFunction } from 'express';
import { logger } from '../../infrastructure/logging/logger';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      correlationId?: string;
    }
  }
}

/**
 * Correlation id generated per request, attached to req so downstream code
 * (and errorHandler) can reference it, and logged alongside method/path/
 * status/latency once the response finishes. This is the operational log —
 * distinct from the AuditEntry trail, which is a product-facing domain
 * record, not a debugging log line.
 *
 * method/originalUrl are captured into local variables BEFORE next() runs,
 * not re-read from req inside the res.on('finish', ...) callback. Express
 * temporarily rewrites req.url as a request descends into nested routers
 * (app -> /api -> /cases), and only restores it when a layer's `next()` is
 * called again afterward — once a handler calls res.json() and returns,
 * nothing unwinds it. By the time 'finish' fires, req.path/req.url can
 * reflect whatever the innermost matched router last trimmed it to (an
 * empty "/" for a router-root route, or a prefix-stripped path for a
 * nested one) instead of the real incoming path. Capturing originalUrl
 * synchronously, before any routing happens, sidesteps that entirely.
 */
export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const correlationId = randomUUID();
  req.correlationId = correlationId;
  const { method, originalUrl } = req;
  const startedAt = Date.now();

  res.on('finish', () => {
    logger.info('http_request', {
      correlationId,
      method,
      path: originalUrl,
      status: res.statusCode,
      durationMs: Date.now() - startedAt,
    });
  });

  next();
}
