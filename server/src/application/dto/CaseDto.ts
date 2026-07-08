import { CaseStatus } from '../../domain/case/CaseStatus';
import { RiskLevel } from '../../domain/case/RiskLevel';
import { InvestigationOutcome, CorrectiveActionStatus } from '../../domain/case/Case';

/**
 * Single source of truth for every shape crossing the application/API
 * boundary. Services return these, never raw Case/AuditEntry domain
 * objects — callers (controllers, tests) never see domain methods they
 * could misuse, and dates are always ISO strings here (JSON has no Date
 * type; converting at the edge means nothing upstream has to think about
 * serialization).
 *
 * NOTE: these shapes conceptually belong in shared/contracts.ts so the
 * client can import them directly. Doing that properly would mean turning
 * shared/ into a real npm workspace package (its own package.json, added
 * to the root workspaces list) so TypeScript's rootDir rules don't choke
 * on a cross-package relative import. That's legitimate infrastructure
 * work, not something to bolt on informally — deferred until the client
 * build actually needs it (documented in decisions.md).
 */

export interface CaseSummaryDto {
  readonly id: string;
  readonly title: string;
  readonly status: CaseStatus;
  readonly riskLevel: RiskLevel | null;
  readonly reportedAt: string;
}

export interface TriageDecisionDto {
  readonly riskLevel: RiskLevel;
  readonly hasInjury: boolean;
  readonly hazardPresent: boolean;
  readonly isRepeatIncident: boolean;
  readonly requiresInvestigation: boolean;
  readonly requiresCorrectiveAction: boolean;
  readonly notes: string | null;
  readonly decidedBy: string;
  readonly decidedAt: string;
}

export interface ClosureEvaluationDto {
  readonly canClose: boolean;
  readonly blockers: readonly string[];
}

export interface CaseDetailDto {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly reportedBy: string;
  readonly reportedAt: string;
  readonly status: CaseStatus;
  readonly riskLevel: RiskLevel | null;
  readonly triageDecision: TriageDecisionDto | null;
  readonly investigationOutcome: InvestigationOutcome | null;
  readonly correctiveActionStatus: CorrectiveActionStatus | null;
  readonly reviewNote: string | null;
  readonly closedAt: string | null;
  readonly closedBy: string | null;
  readonly closureEvaluation: ClosureEvaluationDto;
}

export interface AuditEntryDto {
  readonly id: string;
  readonly caseId: string;
  readonly action: string;
  readonly performedBy: string;
  readonly performedAt: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

export interface CreateCaseInput {
  readonly title: string;
  readonly description: string;
  readonly reportedBy: string;
}

export interface TriageInput {
  readonly hasInjury: boolean;
  readonly hazardPresent: boolean;
  readonly isRepeatIncident: boolean;
  readonly requiresInvestigation: boolean;
  readonly requiresCorrectiveAction: boolean;
  readonly notes?: string;
}

export interface InvestigationInput {
  readonly outcome: InvestigationOutcome;
}

export interface CorrectiveActionInput {
  readonly status: CorrectiveActionStatus;
}

export interface CloseCaseInput {
  readonly reviewNote?: string;
}
