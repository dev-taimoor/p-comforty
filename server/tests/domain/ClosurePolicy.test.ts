import { describe, it, expect } from 'vitest';
import { Case } from '../../src/domain/case/Case';
import { ClosurePolicy } from '../../src/domain/rules/ClosurePolicy';
import { MustBeTriagedRule } from '../../src/domain/rules/rules/MustBeTriagedRule';
import { HighRiskRequiresReviewNoteRule } from '../../src/domain/rules/rules/HighRiskRequiresReviewNoteRule';
import { InvestigationRequiresOutcomeRule } from '../../src/domain/rules/rules/InvestigationRequiresOutcomeRule';
import { CorrectiveActionMustNotBeOpenRule } from '../../src/domain/rules/rules/CorrectiveActionMustNotBeOpenRule';

function buildPolicy() {
  return new ClosurePolicy([
    new MustBeTriagedRule(),
    new HighRiskRequiresReviewNoteRule(),
    new InvestigationRequiresOutcomeRule(),
    new CorrectiveActionMustNotBeOpenRule(),
  ]);
}

function reportCase() {
  return Case.report({ title: 'Loading bay slip', description: 'Wet floor, no sign', reportedBy: 'frontline@example.com' });
}

describe('ClosurePolicy', () => {
  it('blocks closure before triage', () => {
    const c = reportCase();
    const evaluation = buildPolicy().evaluate(c);
    expect(evaluation.canClose).toBe(false);
    expect(evaluation.blockers).toContain('Case has not been triaged yet.');
  });

  it('blocks a high-risk case without a review note', () => {
    const c = reportCase();
    c.applyTriage(
      { hasInjury: true, hazardPresent: true, isRepeatIncident: false, requiresInvestigation: false, requiresCorrectiveAction: false },
      'manager@example.com',
    );
    const evaluation = buildPolicy().evaluate(c);
    expect(evaluation.canClose).toBe(false);
    expect(evaluation.blockers).toContain('A review note is required for high or critical risk cases.');
  });

  it('blocks a case requiring investigation until an outcome is recorded', () => {
    const c = reportCase();
    c.applyTriage(
      { hasInjury: false, hazardPresent: false, isRepeatIncident: false, requiresInvestigation: true, requiresCorrectiveAction: false },
      'manager@example.com',
    );
    expect(buildPolicy().evaluate(c).blockers).toContain('Investigation outcome is missing.');

    c.recordInvestigationOutcome('Cleared', 'manager@example.com');
    expect(buildPolicy().evaluate(c).canClose).toBe(true);
  });

  it('blocks a case with open corrective action', () => {
    const c = reportCase();
    c.applyTriage(
      { hasInjury: false, hazardPresent: false, isRepeatIncident: false, requiresInvestigation: false, requiresCorrectiveAction: true },
      'manager@example.com',
    );
    c.recordCorrectiveActionStatus('Open', 'manager@example.com');
    expect(buildPolicy().evaluate(c).blockers).toContain('Corrective action is still open.');

    c.recordCorrectiveActionStatus('Completed', 'manager@example.com');
    expect(buildPolicy().evaluate(c).canClose).toBe(true);
  });

  it('allows closure once all applicable rules are satisfied', () => {
    const c = reportCase();
    c.applyTriage(
      { hasInjury: false, hazardPresent: false, isRepeatIncident: false, requiresInvestigation: false, requiresCorrectiveAction: false },
      'manager@example.com',
    );
    const evaluation = buildPolicy().evaluate(c);
    expect(evaluation).toEqual({ canClose: true, blockers: [] });
  });
});
