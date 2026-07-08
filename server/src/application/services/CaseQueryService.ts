import { Case } from '../../domain/case/Case';
import { ClosurePolicy } from '../../domain/rules/ClosurePolicy';
import { NotFoundError } from '../../domain/errors/DomainError';
import { CaseRepository } from '../ports/CaseRepository';
import { AuditService } from './AuditService';
import { CaseSummaryDto, CaseDetailDto, ClosureEvaluationDto, AuditEntryDto } from '../dto/CaseDto';
import { toCaseSummaryDto, toCaseDetailDto, toClosureEvaluationDto } from '../mappers/caseMapper';

/**
 * Read-only use cases, kept separate from the command services above.
 * No permission check here beyond being authenticated at all — the
 * proposal only restricts triage/close, so Viewer and Auditor can read
 * everything a ComplianceManager can.
 */
export class CaseQueryService {
  constructor(
    private readonly caseRepository: CaseRepository,
    private readonly closurePolicy: ClosurePolicy,
    private readonly auditService: AuditService,
  ) {}

  async listCases(): Promise<CaseSummaryDto[]> {
    const cases = await this.caseRepository.findAll();
    return cases.map(toCaseSummaryDto);
  }

  async getCaseDetail(caseId: string): Promise<CaseDetailDto> {
    const caseEntity = await this.loadOrThrow(caseId);
    return toCaseDetailDto(caseEntity, this.closurePolicy.evaluate(caseEntity));
  }

  async getClosureEvaluation(caseId: string): Promise<ClosureEvaluationDto> {
    const caseEntity = await this.loadOrThrow(caseId);
    return toClosureEvaluationDto(this.closurePolicy.evaluate(caseEntity));
  }

  async getAuditTrail(caseId: string): Promise<AuditEntryDto[]> {
    await this.loadOrThrow(caseId); // 404 if the case itself doesn't exist
    return this.auditService.getTrail(caseId);
  }

  private async loadOrThrow(caseId: string): Promise<Case> {
    const caseEntity = await this.caseRepository.findById(caseId);
    if (!caseEntity) {
      throw new NotFoundError(`Case '${caseId}' not found.`);
    }
    return caseEntity;
  }
}
