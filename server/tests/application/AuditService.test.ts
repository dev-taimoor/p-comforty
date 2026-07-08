import { describe, it, expect } from 'vitest';
import { createContainer } from '../../src/config/container';
import { AuditEntry } from '../../src/domain/case/AuditEntry';

/**
 * AuditService is a thin funnel (record -> repository.append, getTrail ->
 * repository.findByCaseId + DTO mapping). Ordering/filtering by caseId is
 * already proven at the repository level (InMemoryAuditRepository.test.ts)
 * — retesting that here would add nothing. What's actually worth locking
 * in is the DTO mapping itself: dates must serialize to ISO strings, since
 * that's real logic (Date -> string) that could silently regress.
 */
describe('AuditService', () => {
  it('record() persists an entry that getTrail() returns as a DTO with an ISO date string', async () => {
    const { auditService } = createContainer();
    const entry = AuditEntry.create({
      caseId: 'case-1',
      action: 'CaseTriaged',
      performedBy: 'mgr-1',
      summary: 'Triaged as Low risk.',
    });

    await auditService.record(entry);
    const trail = await auditService.getTrail('case-1');

    expect(trail).toHaveLength(1);
    expect(trail[0]).toMatchObject({
      id: entry.id,
      caseId: 'case-1',
      action: 'CaseTriaged',
      performedBy: 'mgr-1',
      summary: 'Triaged as Low risk.',
    });
    expect(typeof trail[0].performedAt).toBe('string');
    expect(new Date(trail[0].performedAt).toISOString()).toBe(trail[0].performedAt);
  });
});
