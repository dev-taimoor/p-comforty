import { Request, Response, NextFunction, RequestHandler } from 'express';
import { ZodTypeAny } from 'zod';
import { ValidationError } from '../../domain/errors/DomainError';

/**
 * One reusable factory, not one hand-written middleware per route. Every
 * route validates its body/params by passing a schema here — the only
 * thing that varies between routes is which schema, never the validation
 * mechanics (parse, format failure, attach parsed+typed data back onto the
 * request). This is what "no duplicated schemas" and "reusable validators"
 * actually mean in practice: one implementation, N schema arguments.
 */
export function validateBody(schema: ZodTypeAny): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      next(new ValidationError('Request body failed validation.', result.error.flatten()));
      return;
    }
    req.body = result.data;
    next();
  };
}

export function validateParams(schema: ZodTypeAny): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.params);
    if (!result.success) {
      next(new ValidationError('Request params failed validation.', result.error.flatten()));
      return;
    }
    req.params = result.data as typeof req.params;
    next();
  };
}
