import { Case } from '../../domain/case/Case';
import { AuditEntry } from '../../domain/case/AuditEntry';
import { ClosureEvaluation } from '../../domain/rules/ClosurePolicy';
import {
  CaseSummaryDto,
  CaseDetailDto,
  TriageDecisionDto,
  ClosureEvaluationDto,
  AuditEntryDto,
} from '../dto/CaseDto';

/**
 * Every service maps through these functions instead of building DTOs
 * ad hoc — one place decides "what does a case look like on the wire",
 * so the shape can't drift between, say, TriageService's response and
 * CaseQueryService's response.
 */

export function toCaseSummaryDto(caseEntity: Case): CaseSummaryDto {
  return {
    id: caseEntity.id,
    title: caseEntity.title,
    status: caseEntity.status,
    riskLevel: caseEntity.riskLevel,
    reportedAt: caseEntity.reportedAt.toISOString(),
  };
}

function toTriageDecisionDto(caseEntity: Case): TriageDecisionDto | null {
  const decision = caseEntity.triageDecision;
  if (!decision) return null;

  return {
    riskLevel: decision.riskLevel,
    hasInjury: decision.hasInjury,
    hazardPresent: decision.hazardPresent,
    isRepeatIncident: decision.isRepeatIncident,
    requiresInvestigation: decision.requiresInvestigation,
    requiresCorrectiveAction: decision.requiresCorrectiveAction,
    notes: decision.notes,
    decidedBy: decision.decidedBy,
    decidedAt: decision.decidedAt.toISOString(),
  };
}

export function toClosureEvaluationDto(evaluation: ClosureEvaluation): ClosureEvaluationDto {
  return { canClose: evaluation.canClose, blockers: [...evaluation.blockers] };
}

export function toCaseDetailDto(caseEntity: Case, evaluation: ClosureEvaluation): CaseDetailDto {
  return {
    id: caseEntity.id,
    title: caseEntity.title,
    description: caseEntity.description,
    reportedBy: caseEntity.reportedBy,
    reportedAt: caseEntity.reportedAt.toISOString(),
    status: caseEntity.status,
    riskLevel: caseEntity.riskLevel,
    triageDecision: toTriageDecisionDto(caseEntity),
    investigationOutcome: caseEntity.investigationOutcome,
    correctiveActionStatus: caseEntity.correctiveActionStatus,
    reviewNote: caseEntity.reviewNote,
    closedAt: caseEntity.closedAt ? caseEntity.closedAt.toISOString() : null,
    closedBy: caseEntity.closedBy,
    closureEvaluation: toClosureEvaluationDto(evaluation),
  };
}

export function toAuditEntryDto(entry: AuditEntry): AuditEntryDto {
  return {
    id: entry.id,
    caseId: entry.caseId,
    action: entry.action,
    performedBy: entry.performedBy,
    performedAt: entry.performedAt.toISOString(),
    summary: entry.summary,
    metadata: entry.metadata,
  };
}
