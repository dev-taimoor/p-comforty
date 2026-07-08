export type CaseStatus = 'Reported' | 'Triaged' | 'Closed';

const ALLOWED_TRANSITIONS: Record<CaseStatus, readonly CaseStatus[]> = {
  Reported: ['Triaged'],
  Triaged: ['Triaged', 'Closed'],
  Closed: [],
};

export function canTransition(from: CaseStatus, to: CaseStatus): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}
