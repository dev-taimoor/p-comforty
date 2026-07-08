import { describe, it, expect } from 'vitest';
import { Case } from '../../src/domain/case/Case';
import { InMemoryCaseRepository } from '../../src/infrastructure/repositories/InMemoryCaseRepository';

function reportCase(title = 'Loading bay slip') {
  return Case.report({ title, description: 'Wet floor, no sign', reportedBy: 'frontline@example.com' });
}

describe('InMemoryCaseRepository', () => {
  it('returns null for an unknown id', async () => {
    const repo = new InMemoryCaseRepository();
    expect(await repo.findById('does-not-exist')).toBeNull();
  });

  it('save then findById round-trips the case data', async () => {
    const repo = new InMemoryCaseRepository();
    const c = reportCase();
    c.applyTriage(
      { hasInjury: true, hazardPresent: true, isRepeatIncident: false, requiresInvestigation: false, requiresCorrectiveAction: false },
      'manager@example.com',
    );
    await repo.save(c);

    const found = await repo.findById(c.id);
    expect(found).not.toBeNull();
    expect(found!.id).toBe(c.id);
    expect(found!.status).toBe('Triaged');
    expect(found!.riskLevel).toBe('Critical');
  });

  it('findAll returns every saved case', async () => {
    const repo = new InMemoryCaseRepository();
    const a = reportCase('Case A');
    const b = reportCase('Case B');
    await repo.save(a);
    await repo.save(b);

    const all = await repo.findAll();
    expect(all.map((c) => c.id).sort()).toEqual([a.id, b.id].sort());
  });

  it('accepts seed data via constructor (DI-friendly, no singleton setup)', async () => {
    const seeded = reportCase('Seeded case');
    const repo = new InMemoryCaseRepository([seeded]);
    expect(await repo.findById(seeded.id)).not.toBeNull();
  });

  it('mutating a case returned by findById does not affect stored data (isolation)', async () => {
    const repo = new InMemoryCaseRepository();
    const c = reportCase();
    await repo.save(c);

    const firstRead = await repo.findById(c.id);
    firstRead!.applyTriage(
      { hasInjury: true, hazardPresent: true, isRepeatIncident: true, requiresInvestigation: true, requiresCorrectiveAction: true },
      'manager@example.com',
    );

    // firstRead was mutated locally, but never saved back — the repository
    // must still return the original pre-triage state on the next read.
    const secondRead = await repo.findById(c.id);
    expect(secondRead!.status).toBe('Reported');
    expect(secondRead!.riskLevel).toBeNull();
  });

  it('two instances returned from separate findById calls are independent objects', async () => {
    const repo = new InMemoryCaseRepository();
    const c = reportCase();
    await repo.save(c);

    const readA = await repo.findById(c.id);
    const readB = await repo.findById(c.id);
    expect(readA).not.toBe(readB);
  });
});
