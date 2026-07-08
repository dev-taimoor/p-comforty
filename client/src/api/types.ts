/**
 * Hand-mirrored copy of server/src/application/dto/CaseDto.ts. This is a
 * deliberate, logged trade-off (see decisions.md) — making shared/ a real
 * npm workspace package to import these across the client/server boundary
 * wasn't earned at this project's scope. Keep this file's shapes in sync
 * with the server DTOs by hand if either changes.
 */

export type CaseStatus = 'Reported' | 'Triaged' | 'Closed';
export type RiskLevel = 'Low' | 'Medium' | 'High' | 'Critical';
export type InvestigationOutcome = 'Cleared' | 'ConfirmedIssue';
export type CorrectiveActionStatus = 'Open' | 'Completed';
export type Role = 'ComplianceManager' | 'Auditor' | 'Viewer';
export type AuditAction =
  | 'CaseReported'
  | 'CaseTriaged'
  | 'InvestigationOutcomeRecorded'
  | 'CorrectiveActionStatusUpdated'
  | 'ReviewNoteRecorded'
  | 'CaseClosed';

export interface CaseSummaryDto {
  id: string;
  title: string;
  status: CaseStatus;
  riskLevel: RiskLevel | null;
  reportedAt: string;
}

export interface TriageDecisionDto {
  riskLevel: RiskLevel;
  hasInjury: boolean;
  hazardPresent: boolean;
  isRepeatIncident: boolean;
  requiresInvestigation: boolean;
  requiresCorrectiveAction: boolean;
  notes: string | null;
  decidedBy: string;
  decidedAt: string;
}

export interface ClosureEvaluationDto {
  canClose: boolean;
  blockers: string[];
}

export interface CaseDetailDto {
  id: string;
  title: string;
  description: string;
  reportedBy: string;
  reportedAt: string;
  status: CaseStatus;
  riskLevel: RiskLevel | null;
  triageDecision: TriageDecisionDto | null;
  investigationOutcome: InvestigationOutcome | null;
  correctiveActionStatus: CorrectiveActionStatus | null;
  reviewNote: string | null;
  closedAt: string | null;
  closedBy: string | null;
  closureEvaluation: ClosureEvaluationDto;
}

export interface AuditEntryDto {
  id: string;
  caseId: string;
  action: AuditAction;
  performedBy: string;
  performedAt: string;
  summary: string;
  metadata: Record<string, unknown>;
}

export interface CreateCaseInput {
  title: string;
  description: string;
  reportedBy: string;
}

export interface TriageInput {
  hasInjury: boolean;
  hazardPresent: boolean;
  isRepeatIncident: boolean;
  requiresInvestigation: boolean;
  requiresCorrectiveAction: boolean;
  notes?: string;
}

export interface InvestigationInput {
  outcome: InvestigationOutcome;
}

export interface CorrectiveActionInput {
  status: CorrectiveActionStatus;
}

export interface CloseCaseInput {
  reviewNote?: string;
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: unknown;
    correlationId?: string;
  };
}
