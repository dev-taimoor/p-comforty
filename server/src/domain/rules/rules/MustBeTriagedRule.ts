import { ClosureRule, ClosureRuleResult } from '../ClosureRule';
import type { Case } from '../../case/Case';

export class MustBeTriagedRule implements ClosureRule {
  readonly code = 'MUST_BE_TRIAGED';

  evaluate(caseEntity: Case): ClosureRuleResult {
    if (caseEntity.status === 'Reported') {
      return { satisfied: false, reason: 'Case has not been triaged yet.' };
    }
    return { satisfied: true };
  }
}
