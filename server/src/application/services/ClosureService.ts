import { Case } from '../../domain/case/Case';
import { AuthenticatedUser } from '../../domain/permissions/AuthenticatedUser';
import { PermissionService } from '../../domain/permissions/PermissionService';
import { ClosurePolicy } from '../../domain/rules/ClosurePolicy';
import { NotFoundError } from '../../domain/errors/DomainError';
import { CaseRepository } from '../ports/CaseRepository';
import { AuditService } from './AuditService';
import {
  InvestigationInput,
  CorrectiveActionInput,
  CloseCaseInput,
  CaseDetailDto,
} from '../dto/CaseDto';
import { toCaseDetailDto } from '../mappers/caseMapper';

/**
 * Owns the whole closure path: recording the facts closure rules depend on
 * (investigation outcome, corrective action status, review note) and the
 * close attempt itself. Grouping these together (rather than one service
 * per action) reflects that they're all steps toward the same outcome, not
 * independent features.
 */
export class ClosureService {
  constructor(
    private readonly caseRepository: CaseRepository,
    private readonly permissionService: PermissionService,
    private readonly closurePolicy: ClosurePolicy,
    private readonly auditService: AuditService,
  ) {}

  async recordInvestigationOutcome(
    caseId: string,
    user: AuthenticatedUser,
    input: InvestigationInput,
  ): Promise<CaseDetailDto> {
    this.permissionService.assertCan(user.role, 'recordInvestigationOutcome');
    const caseEntity = await this.loadOrThrow(caseId);

    const entry = caseEntity.recordInvestigationOutcome(input.outcome, user.id);
    await this.caseRepository.save(caseEntity);
    await this.auditService.record(entry);

    return this.toDetail(caseEntity);
  }

  async recordCorrectiveActionStatus(
    caseId: string,
    user: AuthenticatedUser,
    input: CorrectiveActionInput,
  ): Promise<CaseDetailDto> {
    this.permissionService.assertCan(user.role, 'recordCorrectiveAction');
    const caseEntity = await this.loadOrThrow(caseId);

    const entry = caseEntity.recordCorrectiveActionStatus(input.status, user.id);
    await this.caseRepository.save(caseEntity);
    await this.auditService.record(entry);

    return this.toDetail(caseEntity);
  }

  /**
   * If a review note is supplied but closure is still blocked for an
   * unrelated reason (e.g. investigation still missing), the note must not
   * be lost: it's saved and audited immediately, BEFORE the close attempt
   * that might throw. A manager's note shouldn't vanish just because they
   * can't close yet for a different reason.
   */
  async closeCase(
    caseId: string,
    user: AuthenticatedUser,
    input: CloseCaseInput,
  ): Promise<CaseDetailDto> {
    this.permissionService.assertCan(user.role, 'close');
    const caseEntity = await this.loadOrThrow(caseId);

    if (input.reviewNote) {
      const noteEntry = caseEntity.recordReviewNote(input.reviewNote, user.id);
      await this.caseRepository.save(caseEntity);
      await this.auditService.record(noteEntry);
    }

    const evaluation = this.closurePolicy.evaluate(caseEntity);
    const closeEntry = caseEntity.close(evaluation, user.id); // throws ClosureBlockedError if blocked

    await this.caseRepository.save(caseEntity);
    await this.auditService.record(closeEntry);

    return this.toDetail(caseEntity);
  }

  private async loadOrThrow(caseId: string): Promise<Case> {
    const caseEntity = await this.caseRepository.findById(caseId);
    if (!caseEntity) {
      throw new NotFoundError(`Case '${caseId}' not found.`);
    }
    return caseEntity;
  }

  private toDetail(caseEntity: Case): CaseDetailDto {
    return toCaseDetailDto(caseEntity, this.closurePolicy.evaluate(caseEntity));
  }
}
