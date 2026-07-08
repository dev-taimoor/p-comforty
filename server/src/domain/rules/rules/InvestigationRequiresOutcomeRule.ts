import { ClosureRule, ClosureRuleResult } from '../ClosureRule';
import type { Case } from '../../case/Case';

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
