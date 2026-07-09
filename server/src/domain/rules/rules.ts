import type { Case } from '../case/Case';
import { isHighOrCriticalRisk } from '../case/RiskLevel';

export interface ClosureRuleResult {
  readonly satisfied: boolean;
  readonly reason?: string;
}

/**
 * One rule, one responsibility, defined here as its own class. Engine
 * composes these instead of a single function with nested conditionals —
 * new closure precondition = new class + one line in ClosurePolicy's rule
 * list, never touching the existing rules (Open/Closed Principle).
 */
export interface ClosureRule {
  readonly code: string;
  evaluate(caseEntity: Case): ClosureRuleResult;
}

export class MustBeTriagedRule implements ClosureRule {
  readonly code = 'MUST_BE_TRIAGED';

  evaluate(caseEntity: Case): ClosureRuleResult {
    if (caseEntity.status === 'Reported') {
      return { satisfied: false, reason: 'Case has not been triaged yet.' };
    }
    return { satisfied: true };
  }
}

export class HighRiskRequiresReviewNoteRule implements ClosureRule {
  readonly code = 'HIGH_RISK_REQUIRES_REVIEW_NOTE';

  evaluate(caseEntity: Case): ClosureRuleResult {
    const riskLevel = caseEntity.riskLevel;
    if (riskLevel && isHighOrCriticalRisk(riskLevel) && !caseEntity.reviewNote?.trim()) {
      return {
        satisfied: false,
        reason: 'A review note is required for high or critical risk cases.',
      };
    }
    return { satisfied: true };
  }
}

export class InvestigationRequiresOutcomeRule implements ClosureRule {
  readonly code = 'INVESTIGATION_REQUIRES_OUTCOME';

  evaluate(caseEntity: Case): ClosureRuleResult {
    const requiresInvestigation = caseEntity.triageDecision?.requiresInvestigation ?? false;
    if (requiresInvestigation && !caseEntity.investigationOutcome) {
      return { satisfied: false, reason: 'Investigation outcome is missing.' };
    }
    return { satisfied: true };
  }
}

export class CorrectiveActionMustNotBeOpenRule implements ClosureRule {
  readonly code = 'CORRECTIVE_ACTION_MUST_NOT_BE_OPEN';

  evaluate(caseEntity: Case): ClosureRuleResult {
    const requiresCorrectiveAction = caseEntity.triageDecision?.requiresCorrectiveAction ?? false;
    if (requiresCorrectiveAction && caseEntity.correctiveActionStatus !== 'Completed') {
      return { satisfied: false, reason: 'Corrective action must be confirmed completed.' };
    }
    return { satisfied: true };
  }
}
