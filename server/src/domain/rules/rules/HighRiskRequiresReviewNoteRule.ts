import { ClosureRule, ClosureRuleResult } from '../ClosureRule';
import { isHighOrCriticalRisk } from '../../case/RiskLevel';
import type { Case } from '../../case/Case';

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
