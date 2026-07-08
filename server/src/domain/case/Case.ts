import { randomUUID } from 'node:crypto';
import { CaseStatus } from './CaseStatus';
import { RiskLevel } from './RiskLevel';
import { TriageDecision, TriageDecisionInput } from './TriageDecision';
import { AuditEntry } from './AuditEntry';
import { ClosureEvaluation } from '../rules/ClosurePolicy';
import { ClosureBlockedError, InvalidStateError } from '../errors/DomainError';

export type InvestigationOutcome = 'Cleared' | 'ConfirmedIssue';
export type CorrectiveActionStatus = 'Open' | 'Completed';

export interface ReportCaseInput {
  readonly title: string;
  readonly description: string;
  readonly reportedBy: string;
  readonly reportedAt?: Date;
}

/**
 * Aggregate root. Owns structural invariants only (valid transitions,
 * "closed means immutable", risk level is always derived from a real
 * TriageDecision) — it does NOT know about roles or the full closure
 * rule set. Permission checks and closure eligibility are cross-cutting
 * concerns that belong to PermissionService and ClosurePolicy, invoked by
 * the application service layer *before* calling into these methods.
 *
 * Every mutation returns the AuditEntry describing what just happened;
 * Case itself never persists anything (no I/O in the domain layer) — the
 * caller (an application service) is responsible for saving both the case
 * and the audit entry.
 */
export class Case {
  private _status: CaseStatus = 'Reported';
  private _riskLevel: RiskLevel | null = null;
  private _triageDecision: TriageDecision | null = null;
  private _investigationOutcome: InvestigationOutcome | null = null;
  private _correctiveActionStatus: CorrectiveActionStatus | null = null;
  private _reviewNote: string | null = null;
  private _closedAt: Date | null = null;
  private _closedBy: string | null = null;

  private constructor(
    readonly id: string,
    readonly title: string,
    readonly description: string,
    readonly reportedBy: string,
    readonly reportedAt: Date,
  ) {}

  static report(input: ReportCaseInput): Case {
    if (!input.title.trim()) {
      throw new Error('Case requires a non-empty title.');
    }
    return new Case(
      randomUUID(),
      input.title,
      input.description,
      input.reportedBy,
      input.reportedAt ?? new Date(),
    );
  }

  get status(): CaseStatus {
    return this._status;
  }

  get riskLevel(): RiskLevel | null {
    return this._riskLevel;
  }

  get triageDecision(): TriageDecision | null {
    return this._triageDecision;
  }

  get investigationOutcome(): InvestigationOutcome | null {
    return this._investigationOutcome;
  }

  get correctiveActionStatus(): CorrectiveActionStatus | null {
    return this._correctiveActionStatus;
  }

  get reviewNote(): string | null {
    return this._reviewNote;
  }

  get closedAt(): Date | null {
    return this._closedAt;
  }

  get closedBy(): string | null {
    return this._closedBy;
  }

  applyTriage(
    input: TriageDecisionInput,
    decidedBy: string,
    decidedAt: Date = new Date(),
  ): AuditEntry {
    this.assertNotClosed();

    const decision = TriageDecision.create(input, decidedBy, decidedAt);
    this._triageDecision = decision;
    this._riskLevel = decision.riskLevel;
    this._status = 'Triaged';

    return AuditEntry.create({
      caseId: this.id,
      action: 'CaseTriaged',
      performedBy: decidedBy,
      performedAt: decidedAt,
      summary: `Triaged as ${decision.riskLevel} risk.`,
      metadata: {
        riskLevel: decision.riskLevel,
        requiresInvestigation: decision.requiresInvestigation,
        requiresCorrectiveAction: decision.requiresCorrectiveAction,
      },
    });
  }

  recordInvestigationOutcome(outcome: InvestigationOutcome, performedBy: string): AuditEntry {
    this.assertNotClosed();
    this._investigationOutcome = outcome;

    return AuditEntry.create({
      caseId: this.id,
      action: 'InvestigationOutcomeRecorded',
      performedBy,
      summary: `Investigation outcome recorded: ${outcome}.`,
      metadata: { outcome },
    });
  }

  recordCorrectiveActionStatus(status: CorrectiveActionStatus, performedBy: string): AuditEntry {
    this.assertNotClosed();
    this._correctiveActionStatus = status;

    return AuditEntry.create({
      caseId: this.id,
      action: 'CorrectiveActionStatusUpdated',
      performedBy,
      summary: `Corrective action status updated to ${status}.`,
      metadata: { status },
    });
  }

  recordReviewNote(note: string, performedBy: string): AuditEntry {
    this.assertNotClosed();
    this._reviewNote = note;

    return AuditEntry.create({
      caseId: this.id,
      action: 'ReviewNoteRecorded',
      performedBy,
      summary: 'Review note recorded.',
    });
  }

  /**
   * Trusts the ClosureEvaluation it is given rather than recomputing rules
   * itself — ClosurePolicy is the single source of truth for whether
   * closure is allowed. This method's only job is to refuse to close when
   * told not to, and to make closure permanent (immutable) once it happens.
   */
  close(evaluation: ClosureEvaluation, closedBy: string): AuditEntry {
    this.assertNotClosed();

    if (!evaluation.canClose) {
      throw new ClosureBlockedError(evaluation.blockers);
    }

    this._status = 'Closed';
    this._closedAt = new Date();
    this._closedBy = closedBy;

    return AuditEntry.create({
      caseId: this.id,
      action: 'CaseClosed',
      performedBy: closedBy,
      summary: 'Case closed.',
    });
  }

  private assertNotClosed(): void {
    if (this._status === 'Closed') {
      throw new InvalidStateError('Closed cases cannot be edited.');
    }
  }
}
