import { Role } from './Role';
import { AuthorizationError } from '../errors/DomainError';

export type CaseAction =
  | 'create'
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
 *
 * Auditor and Viewer end up with identical (empty) permission sets here —
 * the proposal only distinguishes them by read-access semantics, not
 * mutation capability, so there is no branch to write for that difference.
 */
const ROLE_PERMISSIONS: Readonly<Record<Role, ReadonlySet<CaseAction>>> = {
  ComplianceManager: new Set<CaseAction>([
    'create',
    'triage',
    'recordInvestigationOutcome',
    'recordCorrectiveAction',
    'recordReviewNote',
    'close',
  ]),
  Auditor: new Set<CaseAction>([]),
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
