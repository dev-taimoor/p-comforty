import { describe, it, expect } from 'vitest';
import { createContainer } from '../../src/config/container';
import {
  AuthorizationError,
  NotFoundError,
  InvalidStateError,
} from '../../src/domain/errors/DomainError';
import { AuthenticatedUser } from '../../src/domain/permissions/AuthenticatedUser';

const manager: AuthenticatedUser = { id: 'mgr-1', role: 'ComplianceManager' };
const viewer: AuthenticatedUser = { id: 'viewer-1', role: 'Viewer' };

const highRiskTriage = {
  hasInjury: true,
  hazardPresent: true,
  isRepeatIncident: false,
  requiresInvestigation: false,
  requiresCorrectiveAction: false,
};

/**
 * Risk calculation itself is already exhaustively tested in
 * RiskLevel.test.ts, and closure rule combinations in ClosurePolicy.test.ts
 * — these tests exist to prove the SERVICE wires those together correctly
 * (permission check actually runs, a missing case is a 404 not a crash, a
 * closed case can't be re-triaged, the returned DTO actually carries the
 * closure evaluation) rather than re-deriving business logic already
 * covered elsewhere.
 */
describe('TriageService', () => {
  it('records a triage decision, computes risk level, and embeds the closure evaluation in the response', async () => {
    const container = createContainer();
    const summary = await container.caseService.createCase(manager, {
      title: 'Loading bay slip',
      description: 'Wet floor',
      reportedBy: 'frontline@example.com',
    });

    const detail = await container.triageService.recordTriage(summary.id, manager, highRiskTriage);

    expect(detail.status).toBe('Triaged');
    expect(detail.riskLevel).toBe('Critical');
    expect(detail.closureEvaluation.canClose).toBe(false);
    expect(detail.closureEvaluation.blockers).toContain(
      'A review note is required for high or critical risk cases.',
    );
  });

  it('a Viewer cannot record a triage decision', async () => {
    const container = createContainer();
    const summary = await container.caseService.createCase(manager, {
      title: 'x',
      description: 'y',
      reportedBy: 'z',
    });

    await expect(
      container.triageService.recordTriage(summary.id, viewer, highRiskTriage),
    ).rejects.toThrow(AuthorizationError);
  });

  it('triaging an unknown case throws NotFoundError', async () => {
    const container = createContainer();
    await expect(
      container.triageService.recordTriage('does-not-exist', manager, highRiskTriage),
    ).rejects.toThrow(NotFoundError);
  });

  it('triaging an already-closed case throws InvalidStateError', async () => {
    const container = createContainer();
    const summary = await container.caseService.createCase(manager, {
      title: 'x',
      description: 'y',
      reportedBy: 'z',
    });
    const lowRisk = { ...highRiskTriage, hasInjury: false, hazardPresent: false };

    await container.triageService.recordTriage(summary.id, manager, lowRisk);
    await container.closureService.closeCase(summary.id, manager, {});

    await expect(
      container.triageService.recordTriage(summary.id, manager, lowRisk),
    ).rejects.toThrow(InvalidStateError);
  });
});
