import { Case, CaseSnapshot } from '../../domain/case/Case';
import { CaseRepository } from '../../application/ports/CaseRepository';

/**
 * Stores CaseSnapshots (plain data), not live Case instances. This is the
 * key trick: a caller who mutates the Case returned by findById() is
 * mutating a fresh object reconstructed from a snapshot — the stored data
 * is untouched until save() is called again. No manual deep-clone code
 * needed, and it mirrors exactly what a real database does (you always get
 * a fresh hydration of stored bytes, never a live reference into disk).
 *
 * No module-level singleton: this class is instantiated wherever it's
 * needed (composition root, or directly in a test) and handed to whichever
 * service depends on the CaseRepository interface. Each instance owns its
 * own isolated store, so concurrent tests never share state.
 */
export class InMemoryCaseRepository implements CaseRepository {
  private readonly store = new Map<string, CaseSnapshot>();

  constructor(initialCases: readonly Case[] = []) {
    for (const caseEntity of initialCases) {
      this.store.set(caseEntity.id, caseEntity.toSnapshot());
    }
  }

  async findById(id: string): Promise<Case | null> {
    const snapshot = this.store.get(id);
    return snapshot ? Case.fromSnapshot(snapshot) : null;
  }

  async findAll(): Promise<Case[]> {
    return Array.from(this.store.values()).map((snapshot) => Case.fromSnapshot(snapshot));
  }

  async save(caseEntity: Case): Promise<void> {
    this.store.set(caseEntity.id, caseEntity.toSnapshot());
  }
}
