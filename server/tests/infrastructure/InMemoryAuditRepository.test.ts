import { describe, it, expect } from 'vitest';
import { AuditEntry } from '../../src/domain/case/AuditEntry';
import { InMemoryAuditRepository } from '../../src/infrastructure/repositories/InMemoryAuditRepository';

describe('InMemoryAuditRepository', () => {
  it('findByCaseId returns an empty array when nothing has been appended', async () => {
    const repo = new InMemoryAuditRepository();
    expect(await repo.findByCaseId('case-1')).toEqual([]);
  });

  it('append then findByCaseId returns only entries for that case, oldest first', async () => {
    const repo = new InMemoryAuditRepository();
    const early = AuditEntry.create({
      caseId: 'case-1',
      action: 'CaseTriaged',
      performedBy: 'manager@example.com',
      summary: 'Triaged as Medium risk.',
      performedAt: new Date('2026-01-01T10:00:00Z'),
    });
    const late = AuditEntry.create({
      caseId: 'case-1',
      action: 'CaseClosed',
      performedBy: 'manager@example.com',
      summary: 'Case closed.',
      performedAt: new Date('2026-01-02T10:00:00Z'),
    });
    const otherCase = AuditEntry.create({
      caseId: 'case-2',
      action: 'CaseTriaged',
      performedBy: 'manager@example.com',
      summary: 'Triaged as Low risk.',
    });

    await repo.append(late);
    await repo.append(early);
    await repo.append(otherCase);

    const entries = await repo.findByCaseId('case-1');
    expect(entries.map((e) => e.action)).toEqual(['CaseTriaged', 'CaseClosed']);
  });

  it('accepts seed data via constructor (DI-friendly, no singleton setup)', async () => {
    const seeded = AuditEntry.create({
      caseId: 'case-1',
      action: 'CaseTriaged',
      performedBy: 'manager@example.com',
      summary: 'Triaged as Low risk.',
    });
    const repo = new InMemoryAuditRepository([seeded]);
    expect(await repo.findByCaseId('case-1')).toEqual([seeded]);
  });
});
