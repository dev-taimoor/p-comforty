import { AuditEntry } from '../../domain/case/AuditEntry';
import { AuditRepository } from '../ports/AuditRepository';
import { AuditEntryDto } from '../dto/CaseDto';
import { toAuditEntryDto } from '../mappers/caseMapper';

/**
 * Every mutating service depends on THIS, not on AuditRepository directly.
 * AuditEntry construction already happens inside Case's own methods (the
 * domain owns "what counts as an auditable fact"), so this class doesn't
 * construct anything — its job is to be the single funnel all audit
 * persistence goes through, so a future cross-cutting concern (structured
 * logging, an outbound event, metrics) has exactly one place to hook into
 * instead of N call sites across every service.
 */
export class AuditService {
  constructor(private readonly auditRepository: AuditRepository) {}

  async record(entry: AuditEntry): Promise<void> {
    await this.auditRepository.append(entry);
  }

  async getTrail(caseId: string): Promise<AuditEntryDto[]> {
    const entries = await this.auditRepository.findByCaseId(caseId);
    return entries.map(toAuditEntryDto);
  }
}
