import { Role } from './Role';
import { AuthorizationError } from '../errors/DomainError';

export type CaseAction =
  | 'triage'
  | 'recordInvestigationOutcome'
  | 'recordCorrectiveAction'
  | 'recordReviewNote'
  | 'close';

/**
 * Data-driven capability table, not scattered if/else. Adding a role or an
 * action means editing this map, never adding a branch elsewhere (OCP).
 * Deliberately has zero knowledge of case state — that's ClosurePolicy's job.
 * Stateless and dependency-free: trivially unit testable, trivially reused
 * from any service without DI ceremony.
 */
const ROLE_PERMISSIONS: Readonly<Record<Role, ReadonlySet<CaseAction>>> = {
  Manager: new Set<CaseAction>([
    'triage',
    'recordInvestigationOutcome',
    'recordCorrectiveAction',
    'recordReviewNote',
    'close',
  ]),
  Viewer: new Set<CaseAction>([]),
};

export class PermissionService {
  can(role: Role, action: CaseAction): boolean {
    return ROLE_PERMISSIONS[role].has(action);
  }

  assertCan(role: Role, action: CaseAction): void {
    if (!this.can(role, action)) {
      throw new AuthorizationError(
        `Role '${role}' is not permitted to perform '${action}'.`,
      );
    }
  }
}
