import { ClosureRule } from './ClosureRule';
import type { Case } from '../case/Case';

export interface ClosureEvaluation {
  readonly canClose: boolean;
  readonly blockers: readonly string[];
}

/**
 * Single source of truth for "can this case close, and if not, why".
 * Powers both enforcement (Case.close throws using this result) and the
 * read-side "why is this blocked" helper the UI displays — one
 * implementation, so the two can never drift apart.
 *
 * Takes its rule set via constructor injection: tests can compose a subset
 * of rules, or a fake rule, without touching this class at all.
 */
export class ClosurePolicy {
  constructor(private readonly rules: readonly ClosureRule[]) {}

  evaluate(caseEntity: Case): ClosureEvaluation {
    const blockers = this.rules
      .map((rule) => rule.evaluate(caseEntity))
      .filter((result) => !result.satisfied)
      .map((result) => result.reason ?? 'Closure rule not satisfied.');

    return { canClose: blockers.length === 0, blockers };
  }
}
