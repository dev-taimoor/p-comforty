import { describe, it, expect } from 'vitest';
import { Case } from '../../src/domain/case/Case';
import { InvalidStateError, ClosureBlockedError } from '../../src/domain/errors/DomainError';

function reportCase() {
  return Case.report({ title: 'Loading bay slip', description: 'Wet floor, no sign', reportedBy: 'frontline@example.com' });
}

describe('Case', () => {
  it('starts in Reported status with no risk level', () => {
    const c = reportCase();
    expect(c.status).toBe('Reported');
    expect(c.riskLevel).toBeNull();
  });

  it('applyTriage moves the case to Triaged and sets the derived risk level', () => {
    const c = reportCase();
    c.applyTriage(
      { hasInjury: true, hazardPresent: true, isRepeatIncident: false, requiresInvestigation: false, requiresCorrectiveAction: false },
      'manager@example.com',
    );
    expect(c.status).toBe('Triaged');
    expect(c.riskLevel).toBe('Critical');
  });

  it('applyTriage auto-sets correctiveActionStatus to Open when corrective action is required', () => {
    const c = reportCase();
    c.applyTriage(
      { hasInjury: false, hazardPresent: false, isRepeatIncident: false, requiresInvestigation: false, requiresCorrectiveAction: true },
      'manager@example.com',
    );
    expect(c.correctiveActionStatus).toBe('Open');
  });

  it('applyTriage leaves correctiveActionStatus null when corrective action is not required', () => {
    const c = reportCase();
    c.applyTriage(
      { hasInjury: false, hazardPresent: false, isRepeatIncident: false, requiresInvestigation: false, requiresCorrectiveAction: false },
      'manager@example.com',
    );
    expect(c.correctiveActionStatus).toBeNull();
  });

  it('applyTriage returns a CaseTriaged audit entry', () => {
    const c = reportCase();
    const entry = c.applyTriage(
      { hasInjury: false, hazardPresent: false, isRepeatIncident: false, requiresInvestigation: false, requiresCorrectiveAction: false },
      'manager@example.com',
    );
    expect(entry.action).toBe('CaseTriaged');
    expect(entry.caseId).toBe(c.id);
    expect(entry.performedBy).toBe('manager@example.com');
  });

  it('applyTriage on an already-Triaged case throws InvalidStateError (no re-triage)', () => {
    const c = reportCase();
    c.applyTriage(
      { hasInjury: false, hazardPresent: false, isRepeatIncident: false, requiresInvestigation: true, requiresCorrectiveAction: false },
      'manager@example.com',
    );
    expect(() =>
      c.applyTriage(
        { hasInjury: true, hazardPresent: true, isRepeatIncident: false, requiresInvestigation: true, requiresCorrectiveAction: false },
        'manager@example.com',
      ),
    ).toThrow(InvalidStateError);
  });

  it('close() throws ClosureBlockedError when given a blocked evaluation', () => {
    const c = reportCase();
    expect(() =>
      c.close({ canClose: false, blockers: ['Case has not been triaged yet.'] }, 'manager@example.com'),
    ).toThrow(ClosureBlockedError);
  });

  it('close() succeeds and sets closedAt/closedBy when given a clear evaluation', () => {
    const c = reportCase();
    c.applyTriage(
      { hasInjury: false, hazardPresent: false, isRepeatIncident: false, requiresInvestigation: false, requiresCorrectiveAction: false },
      'manager@example.com',
    );
    c.close({ canClose: true, blockers: [] }, 'manager@example.com');
    expect(c.status).toBe('Closed');
    expect(c.closedBy).toBe('manager@example.com');
    expect(c.closedAt).not.toBeNull();
  });

  it('a closed case cannot be edited', () => {
    const c = reportCase();
    c.applyTriage(
      { hasInjury: false, hazardPresent: false, isRepeatIncident: false, requiresInvestigation: false, requiresCorrectiveAction: false },
      'manager@example.com',
    );
    c.close({ canClose: true, blockers: [] }, 'manager@example.com');

    expect(() =>
      c.applyTriage(
        { hasInjury: true, hazardPresent: false, isRepeatIncident: false, requiresInvestigation: false, requiresCorrectiveAction: false },
        'manager@example.com',
      ),
    ).toThrow(InvalidStateError);
    expect(() => c.recordReviewNote('late note', 'manager@example.com')).toThrow(InvalidStateError);
  });
});
