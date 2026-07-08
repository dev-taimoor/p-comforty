import { randomUUID } from 'node:crypto';

export type AuditAction =
  | 'CaseReported'
  | 'CaseTriaged'
  | 'InvestigationOutcomeRecorded'
  | 'CorrectiveActionStatusUpdated'
  | 'ReviewNoteRecorded'
  | 'CaseClosed';

export interface AuditEntryParams {
  readonly caseId: string;
  readonly action: AuditAction;
  readonly performedBy: string;
  readonly summary: string;
  readonly performedAt?: Date;
  readonly metadata?: Readonly<Record<string, unknown>>;
}

/**
 * Immutable, append-only fact: "this happened, at this time, by this actor".
 * No update/delete method exists anywhere on purpose — the audit trail's
 * integrity depends on there being no code path that can rewrite history.
 */
export class AuditEntry {
  private constructor(
    readonly id: string,
    readonly caseId: string,
    readonly action: AuditAction,
    readonly performedBy: string,
    readonly performedAt: Date,
    readonly summary: string,
    readonly metadata: Readonly<Record<string, unknown>>,
  ) {
    Object.freeze(this);
  }

  static create(params: AuditEntryParams): AuditEntry {
    return new AuditEntry(
      randomUUID(),
      params.caseId,
      params.action,
      params.performedBy,
      params.performedAt ?? new Date(),
      params.summary,
      params.metadata ?? {},
    );
  }
}
