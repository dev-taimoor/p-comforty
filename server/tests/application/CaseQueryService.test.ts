import { describe, it, expect } from 'vitest';
import { createContainer } from '../../src/config/container';
import { NotFoundError } from '../../src/domain/errors/DomainError';
import { AuthenticatedUser } from '../../src/domain/permissions/AuthenticatedUser';

const manager: AuthenticatedUser = { id: 'mgr-1', role: 'ComplianceManager' };

describe('CaseQueryService', () => {
  it('getCaseDetail throws NotFoundError for an unknown case id', async () => {
    const { caseQueryService } = createContainer();
    await expect(caseQueryService.getCaseDetail('does-not-exist')).rejects.toThrow(NotFoundError);
  });

  /**
   * The alternative implementation (return [] for an unknown case) looks
   * equally reasonable at a glance but hides real bugs: a client that
   * mistyped a case id would see "no audit history yet" instead of "this
   * case doesn't exist" — worth locking in as a deliberate choice.
   */
  it('getAuditTrail throws NotFoundError for an unknown case id, rather than silently returning []', async () => {
    const { caseQueryService } = createContainer();
    await expect(caseQueryService.getAuditTrail('does-not-exist')).rejects.toThrow(NotFoundError);
  });

  it('listCases reflects a case created through CaseService', async () => {
    const container = createContainer();
    const summary = await container.caseService.createCase(manager, {
      title: 'Loading bay slip',
      description: 'Wet floor',
      reportedBy: 'frontline@example.com',
    });

    const all = await container.caseQueryService.listCases();
    expect(all.map((c) => c.id)).toContain(summary.id);
  });
});
