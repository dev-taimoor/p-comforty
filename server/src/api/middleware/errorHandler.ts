import { Request, Response, NextFunction } from 'express';
import {
  DomainError,
  ValidationError,
  NotFoundError,
  AuthorizationError,
  InvalidStateError,
  ClosureBlockedError,
} from '../../domain/errors/DomainError';
import { logger } from '../../infrastructure/logging/logger';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const STATUS_BY_ERROR_CLASS = new Map<Function, number>([
  [ValidationError, 400],
  [NotFoundError, 404],
  [AuthorizationError, 403],
  [InvalidStateError, 409],
  [ClosureBlockedError, 422],
]);

/**
 * The ONLY place in the codebase that knows HTTP status codes exist.
 * Controllers never try/catch a business error — they let it propagate
 * here, where it's mapped once by DomainError subclass. Unknown/unexpected
 * errors are logged with their stack trace and never leak details to the
 * client (generic 500 message only).
 *
 * Must keep all four parameters (including the unused `_next`) — Express
 * detects error-handling middleware by function arity.
 */
export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction,
): void {
  if (err instanceof DomainError) {
    const status = STATUS_BY_ERROR_CLASS.get(err.constructor) ?? 400;
    const body: { error: { code: string; message: string; details?: unknown; correlationId?: string } } = {
      error: { code: err.code, message: err.message, correlationId: req.correlationId },
    };

    if (err instanceof ValidationError && err.details !== undefined) {
      body.error.details = err.details;
    }
    if (err instanceof ClosureBlockedError) {
      body.error.details = { blockers: err.blockers };
    }

    res.status(status).json(body);
    return;
  }

  logger.error('unhandled_error', {
    correlationId: req.correlationId,
    path: req.path,
    message: err instanceof Error ? err.message : String(err),
    stack: err instanceof Error ? err.stack : undefined,
  });

  res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'Something went wrong.', correlationId: req.correlationId },
  });
}
