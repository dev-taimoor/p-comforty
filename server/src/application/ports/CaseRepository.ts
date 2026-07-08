import type { Case } from '../../domain/case/Case';

/**
 * Consumer-owned port: this interface lives in the application layer, not
 * next to whatever implements it. Application/domain code depends only on
 * this contract — never on InMemoryCaseRepository or a future
 * MongoCaseRepository directly (Dependency Inversion). That's what makes
 * swapping storage later a matter of writing one new adapter class, not a
 * rewrite of services, controllers, or tests.
 *
 * Every method is async even though the in-memory adapter is internally
 * synchronous — the interface must not leak "this happens to be
 * synchronous today" into calling code, or the Mongo swap would require
 * touching every call site.
 */
export interface CaseRepository {
  findById(id: string): Promise<Case | null>;
  findAll(): Promise<Case[]>;
  save(caseEntity: Case): Promise<void>;
}
