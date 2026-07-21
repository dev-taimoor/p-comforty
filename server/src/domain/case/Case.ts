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

export interface TriageDecisionSnapshot {
  readonly hasInjury: boolean;
  readonly hazardPresent: boolean;
  readonly isRepeatIncident: boolean;
  readonly requiresInvestigation: boolean;
  readonly requiresCorrectiveAction: boolean;
  readonly notes: string | null;
  readonly decidedBy: string;
  readonly decidedAt: Date;
}

/**
 * Plain-data snapshot of a Case's full state. This is the ONLY way to get
 * data out of a Case for storage, and the ONLY way to reconstruct one back —
 * a deliberate seam. Repositories use it to store/return copies instead of
 * live references (no shared mutable state between what's stored and what a
 * caller holds), and it is the exact shape a future Mongo mapper would use
 * to read/write documents (see ARCHITECTURE.md §16).
 */
export interface CaseSnapshot {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly reportedBy: string;
  readonly reportedAt: Date;
  readonly status: CaseStatus;
  readonly triageDecision: TriageDecisionSnapshot | null;
  readonly investigationOutcome: InvestigationOutcome | null;
  readonly correctiveActionStatus: CorrectiveActionStatus | null;
  readonly reviewNote: string | null;
  readonly closedAt: Date | null;
  readonly closedBy: string | null;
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
    if (this._status !== 'Reported') {
      throw new InvalidStateError('Case has already been triaged and cannot be re-triaged.');
    }

    const decision = TriageDecision.create(input, decidedBy, decidedAt);
    this._triageDecision = decision;
    this._riskLevel = decision.riskLevel;
    this._status = 'Triaged';
    if (decision.requiresCorrectiveAction) {
      this._correctiveActionStatus = 'Open';
    }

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

  toSnapshot(): CaseSnapshot {
    const decision = this._triageDecision;
    return {
      id: this.id,
      title: this.title,
      description: this.description,
      reportedBy: this.reportedBy,
      reportedAt: new Date(this.reportedAt.getTime()),
      status: this._status,
      triageDecision: decision
        ? {
            hasInjury: decision.hasInjury,
            hazardPresent: decision.hazardPresent,
            isRepeatIncident: decision.isRepeatIncident,
            requiresInvestigation: decision.requiresInvestigation,
            requiresCorrectiveAction: decision.requiresCorrectiveAction,
            notes: decision.notes,
            decidedBy: decision.decidedBy,
            decidedAt: new Date(decision.decidedAt.getTime()),
          }
        : null,
      investigationOutcome: this._investigationOutcome,
      correctiveActionStatus: this._correctiveActionStatus,
      reviewNote: this._reviewNote,
      closedAt: this._closedAt ? new Date(this._closedAt.getTime()) : null,
      closedBy: this._closedBy,
    };
  }

  /**
   * Reconstructs a Case from a snapshot without replaying its methods (no
   * spurious audit entries, no re-validation of already-recorded facts).
   * Only infrastructure code (repositories, future Mongo mapper) should ever
   * call this — application/domain code always goes through the
   * invariant-enforcing methods above.
   */
  static fromSnapshot(snapshot: CaseSnapshot): Case {
    const c = new Case(
      snapshot.id,
      snapshot.title,
      snapshot.description,
      snapshot.reportedBy,
      new Date(snapshot.reportedAt.getTime()),
    );

    c._status = snapshot.status;
    c._triageDecision = snapshot.triageDecision
      ? TriageDecision.create(
          {
            hasInjury: snapshot.triageDecision.hasInjury,
            hazardPresent: snapshot.triageDecision.hazardPresent,
            isRepeatIncident: snapshot.triageDecision.isRepeatIncident,
            requiresInvestigation: snapshot.triageDecision.requiresInvestigation,
            requiresCorrectiveAction: snapshot.triageDecision.requiresCorrectiveAction,
            notes: snapshot.triageDecision.notes ?? undefined,
          },
          snapshot.triageDecision.decidedBy,
          new Date(snapshot.triageDecision.decidedAt.getTime()),
        )
      : null;
    c._riskLevel = c._triageDecision?.riskLevel ?? null;
    c._investigationOutcome = snapshot.investigationOutcome;
    c._correctiveActionStatus = snapshot.correctiveActionStatus;
    c._reviewNote = snapshot.reviewNote;
    c._closedAt = snapshot.closedAt ? new Date(snapshot.closedAt.getTime()) : null;
    c._closedBy = snapshot.closedBy;

    return c;
  }
}
