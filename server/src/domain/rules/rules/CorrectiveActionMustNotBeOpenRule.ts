import { ClosureRule, ClosureRuleResult } from '../ClosureRule';
import type { Case } from '../../case/Case';

export class CorrectiveActionMustNotBeOpenRule implements ClosureRule {
  readonly code = 'CORRECTIVE_ACTION_MUST_NOT_BE_OPEN';

  evaluate(caseEntity: Case): ClosureRuleResult {
    const requiresCorrectiveAction = caseEntity.triageDecision?.requiresCorrectiveAction ?? false;
    if (requiresCorrectiveAction && caseEntity.correctiveActionStatus === 'Open') {
      return { satisfied: false, reason: 'Corrective action is still open.' };
    }
    return { satisfied: true };
  }
}
