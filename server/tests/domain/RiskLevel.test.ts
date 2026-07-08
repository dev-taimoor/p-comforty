import { describe, it, expect } from 'vitest';
import { calculateRiskLevel } from '../../src/domain/case/RiskLevel';

describe('calculateRiskLevel', () => {
  it.each([
    [{ hasInjury: false, hazardPresent: false, isRepeatIncident: false }, 'Low'],
    [{ hasInjury: false, hazardPresent: true, isRepeatIncident: false }, 'Medium'],
    [{ hasInjury: false, hazardPresent: false, isRepeatIncident: true }, 'Medium'],
    [{ hasInjury: false, hazardPresent: true, isRepeatIncident: true }, 'High'],
    [{ hasInjury: true, hazardPresent: false, isRepeatIncident: false }, 'High'],
    [{ hasInjury: true, hazardPresent: true, isRepeatIncident: false }, 'Critical'],
    [{ hasInjury: true, hazardPresent: false, isRepeatIncident: true }, 'Critical'],
    [{ hasInjury: true, hazardPresent: true, isRepeatIncident: true }, 'Critical'],
  ] as const)('%o -> %s', (input, expected) => {
    expect(calculateRiskLevel(input)).toBe(expected);
  });
});
