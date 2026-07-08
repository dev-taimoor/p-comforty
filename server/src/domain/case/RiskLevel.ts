export type RiskLevel = 'Low' | 'Medium' | 'High' | 'Critical';

export interface RiskAssessmentInput {
  readonly hasInjury: boolean;
  readonly hazardPresent: boolean;
  readonly isRepeatIncident: boolean;
}

/**
 * Pure scoring function: injury weighs heaviest, hazard presence and repeat
 * incidents each add one point. Deterministic and side-effect free so it can
 * be tested as a plain input -> output matrix (proposal calls this out
 * explicitly as a "good area to test").
 */
export function calculateRiskLevel(input: RiskAssessmentInput): RiskLevel {
  const score =
    (input.hasInjury ? 2 : 0) +
    (input.hazardPresent ? 1 : 0) +
    (input.isRepeatIncident ? 1 : 0);

  if (score >= 3) return 'Critical';
  if (score === 2) return 'High';
  if (score === 1) return 'Medium';
  return 'Low';
}

export function isHighOrCriticalRisk(level: RiskLevel): boolean {
  return level === 'High' || level === 'Critical';
}
