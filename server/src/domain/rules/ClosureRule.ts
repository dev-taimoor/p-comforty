import type { Case } from '../case/Case';

export interface ClosureRuleResult {
  readonly satisfied: boolean;
  readonly reason?: string;
}

/**
 * One rule, one responsibility, one file. Engine composes these instead of
 * a single function with nested conditionals — new closure precondition =
 * new file + one line in ClosurePolicy's rule list, never touching the
 * existing rules (Open/Closed Principle).
 */
export interface ClosureRule {
  readonly code: string;
  evaluate(caseEntity: Case): ClosureRuleResult;
}
