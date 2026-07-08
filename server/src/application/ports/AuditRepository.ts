import type { AuditEntry } from '../../domain/case/AuditEntry';

/**
 * Deliberately has no update/delete method. The audit trail is append-only
 * by contract, not just by convention — code that only has this interface
 * to work with cannot rewrite or erase history even by mistake.
 */
export interface AuditRepository {
  append(entry: AuditEntry): Promise<void>;
  findByCaseId(caseId: string): Promise<AuditEntry[]>;
}
