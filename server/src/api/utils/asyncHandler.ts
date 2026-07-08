import { Request, Response, NextFunction, RequestHandler } from 'express';

/**
 * Express 4 does not catch rejected promises from async handlers on its
 * own. Wrapping every route registration with this means controller
 * methods can stay free of try/catch (business errors just propagate to
 * errorHandler as designed) without silently swallowing unhandled
 * rejections.
 */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>,
): RequestHandler {
  return (req, res, next) => {
    fn(req, res, next).catch(next);
  };
}
