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
 */
export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const correlationId = randomUUID();
  req.correlationId = correlationId;
  const startedAt = Date.now();

  res.on('finish', () => {
    logger.info('http_request', {
      correlationId,
      method: req.method,
      path: req.path,
      status: res.statusCode,
      durationMs: Date.now() - startedAt,
    });
  });

  next();
}
