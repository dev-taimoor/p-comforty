import { Request, Response, NextFunction } from 'express';
import { Role } from '../../domain/permissions/Role';
import { AuthenticatedUser } from '../../domain/permissions/AuthenticatedUser';
import { AuthorizationError, ValidationError } from '../../domain/errors/DomainError';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

const VALID_ROLES: readonly Role[] = ['ComplianceManager', 'Auditor', 'Viewer'];

function isRole(value: string): value is Role {
  return (VALID_ROLES as readonly string[]).includes(value);
}

/**
 * Fake-identity middleware. There is no real login in this assessment (out
 * of scope) — a caller declares who they are via headers, and this is the
 * ONE place that turns that into req.user. Every route after this trusts
 * req.user without re-parsing headers itself.
 */
export function attachUser(req: Request, _res: Response, next: NextFunction): void {
  const roleHeader = req.header('x-user-role');
  const userId = req.header('x-user-id') ?? 'dev-user';

  if (!roleHeader || !isRole(roleHeader)) {
    next(new ValidationError(`Missing or invalid x-user-role header. Expected one of: ${VALID_ROLES.join(', ')}.`));
    return;
  }

  req.user = { id: userId, role: roleHeader };
  next();
}

/**
 * Route-level authorization gate — the FIRST line of defense: cheap, fails
 * fast, keeps disallowed requests from doing any work at all.
 *
 * This is deliberately not the ONLY gate. The application service layer
 * (see PermissionService.assertCan calls in TriageService/ClosureService/
 * CaseService) re-checks the same permission independently before mutating
 * anything. Defense in depth: this middleware can be bypassed by a routing
 * mistake (a route added without requireRole(...)), a future non-HTTP entry
 * point (a queue worker, a CLI script, a test calling the service directly),
 * or a bug in this file — none of those failure modes matter as long as the
 * service layer's own check is unconditional. Two independent gates that
 * both have to agree is a fundamentally different risk profile than one
 * gate that everything trusts.
 */
export function requireRole(...allowed: Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user || !allowed.includes(req.user.role)) {
      next(new AuthorizationError(`This action requires one of: ${allowed.join(', ')}.`));
      return;
    }
    next();
  };
}

/**
 * Controllers need req.user as a non-optional AuthenticatedUser — attachUser
 * always runs before any route and either sets it or stops the request, so
 * it's genuinely never undefined by the time a controller executes. That
 * guarantee lived only in a comment before, backed by a `req.user!`
 * non-null assertion at every call site. This makes it an explicit,
 * defensive check instead: if the invariant is ever violated (a future
 * route wired without attachUser, a refactor that reorders middleware), this
 * throws a clear AuthorizationError rather than a silent `undefined.role`
 * TypeError deep inside a service.
 */
export function getAuthenticatedUser(req: Request): AuthenticatedUser {
  if (!req.user) {
    throw new AuthorizationError('No authenticated user on request — attachUser must run before this route.');
  }
  return req.user;
}
