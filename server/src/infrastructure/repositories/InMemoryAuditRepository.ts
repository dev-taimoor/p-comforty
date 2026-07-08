import { AuditEntry } from '../../domain/case/AuditEntry';
import { AuditRepository } from '../../application/ports/AuditRepository';

/**
 * AuditEntry is already an immutable, frozen value object (see
 * domain/case/AuditEntry.ts), so unlike the case repository this one can
 * safely hand back the same instances it stored — there is no setter for a
 * caller to abuse. Storage is a plain append-only array, matching the
 * append() method the port exposes.
 */
export class InMemoryAuditRepository implements AuditRepository {
  private readonly entries: AuditEntry[] = [];

  constructor(initialEntries: readonly AuditEntry[] = []) {
    this.entries = [...initialEntries];
  }

  async append(entry: AuditEntry): Promise<void> {
    this.entries.push(entry);
  }

  async findByCaseId(caseId: string): Promise<AuditEntry[]> {
    return this.entries
      .filter((entry) => entry.caseId === caseId)
      .sort((a, b) => a.performedAt.getTime() - b.performedAt.getTime());
  }
}
