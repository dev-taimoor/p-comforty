import { describe, it, expect } from 'vitest';
import { createContainer } from '../../src/config/container';
import { AuthorizationError, ClosureBlockedError } from '../../src/domain/errors/DomainError';
import { AuthenticatedUser } from '../../src/domain/permissions/AuthenticatedUser';

const manager: AuthenticatedUser = { id: 'mgr-1', role: 'ComplianceManager' };
const viewer: AuthenticatedUser = { id: 'viewer-1', role: 'Viewer' };

async function createReportedCase(container: ReturnType<typeof createContainer>) {
  return container.caseService.createCase(manager, {
    title: 'Loading bay slip',
    description: 'Wet floor',
    reportedBy: 'frontline@example.com',
  });
}

describe('ClosureService', () => {
  it('closeCase throws ClosureBlockedError before a case has been triaged', async () => {
    const container = createContainer();
    const summary = await createReportedCase(container);

    await expect(container.closureService.closeCase(summary.id, manager, {})).rejects.toThrow(
      ClosureBlockedError,
    );
  });

  it('closeCase succeeds once triaged with no extra requirements', async () => {
    const container = createContainer();
    const summary = await createReportedCase(container);
    await container.triageService.recordTriage(summary.id, manager, {
      hasInjury: false,
      hazardPresent: false,
      isRepeatIncident: false,
      requiresInvestigation: false,
      requiresCorrectiveAction: false,
    });

    const closed = await container.closureService.closeCase(summary.id, manager, {});

    expect(closed.status).toBe('Closed');
    expect(closed.closedBy).toBe('mgr-1');
    expect(closed.closedAt).not.toBeNull();
  });

  /**
   * This locks in a specific design decision from ClosureService.closeCase:
   * a supplied review note is saved+audited BEFORE the close attempt that
   * might still throw for an unrelated reason. Without this test, a future
   * refactor could reorder those two steps (save only after a successful
   * close) and silently lose a manager's note whenever closure happens to
   * be blocked by something else — a real, easy-to-introduce regression.
   */
  it('a review note is persisted even when closure is still blocked for a different reason', async () => {
    const container = createContainer();
    const summary = await createReportedCase(container);
    await container.triageService.recordTriage(summary.id, manager, {
      hasInjury: true,
      hazardPresent: true,
      isRepeatIncident: false,
      requiresInvestigation: true,
      requiresCorrectiveAction: false,
    });

    await expect(
      container.closureService.closeCase(summary.id, manager, {
        reviewNote: 'Reviewed, awaiting investigation outcome.',
      }),
    ).rejects.toThrow(ClosureBlockedError);

    const detail = await container.caseQueryService.getCaseDetail(summary.id);
    expect(detail.reviewNote).toBe('Reviewed, awaiting investigation outcome.');
    expect(detail.status).toBe('Triaged');
  });

  it('recording an investigation outcome unblocks a case that only needed that', async () => {
    const container = createContainer();
    const summary = await createReportedCase(container);
    await container.triageService.recordTriage(summary.id, manager, {
      hasInjury: false,
      hazardPresent: false,
      isRepeatIncident: false,
      requiresInvestigation: true,
      requiresCorrectiveAction: false,
    });

    const beforeOutcome = await container.caseQueryService.getClosureEvaluation(summary.id);
    expect(beforeOutcome.canClose).toBe(false);

    const afterOutcome = await container.closureService.recordInvestigationOutcome(summary.id, manager, {
      outcome: 'Cleared',
    });
    expect(afterOutcome.closureEvaluation.canClose).toBe(true);
  });

  it('a Viewer cannot close a case', async () => {
    const container = createContainer();
    const summary = await createReportedCase(container);

    await expect(container.closureService.closeCase(summary.id, viewer, {})).rejects.toThrow(
      AuthorizationError,
    );
  });
});
