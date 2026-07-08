import { RiskLevel, RiskAssessmentInput, calculateRiskLevel } from './RiskLevel';

export interface TriageDecisionInput extends RiskAssessmentInput {
  readonly requiresInvestigation: boolean;
  readonly requiresCorrectiveAction: boolean;
  readonly notes?: string;
}

/**
 * Immutable value object: once a triage decision is recorded it is a fact
 * about what was decided and when — never mutated, only superseded by a new
 * TriageDecision if the case is re-triaged.
 */
export class TriageDecision {
  private constructor(
    readonly riskLevel: RiskLevel,
    readonly hasInjury: boolean,
    readonly hazardPresent: boolean,
    readonly isRepeatIncident: boolean,
    readonly requiresInvestigation: boolean,
    readonly requiresCorrectiveAction: boolean,
    readonly notes: string | null,
    readonly decidedBy: string,
    readonly decidedAt: Date,
  ) {
    Object.freeze(this);
  }

  static create(
    input: TriageDecisionInput,
    decidedBy: string,
    decidedAt: Date = new Date(),
  ): TriageDecision {
    if (!decidedBy.trim()) {
      throw new Error('TriageDecision requires a decidedBy identity.');
    }
    const riskLevel = calculateRiskLevel(input);
    return new TriageDecision(
      riskLevel,
      input.hasInjury,
      input.hazardPresent,
      input.isRepeatIncident,
      input.requiresInvestigation,
      input.requiresCorrectiveAction,
      input.notes ?? null,
      decidedBy,
      decidedAt,
    );
  }
}
