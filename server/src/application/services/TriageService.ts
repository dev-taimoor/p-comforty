import { AuthenticatedUser } from '../../domain/permissions/AuthenticatedUser';
import { PermissionService } from '../../domain/permissions/PermissionService';
import { ClosurePolicy } from '../../domain/rules/ClosurePolicy';
import { NotFoundError } from '../../domain/errors/DomainError';
import { CaseRepository } from '../ports/CaseRepository';
import { AuditService } from './AuditService';
import { TriageInput, CaseDetailDto } from '../dto/CaseDto';
import { toCaseDetailDto } from '../mappers/caseMapper';

/**
 * Orchestration only: load -> authorize -> delegate to the domain -> persist
 * -> audit -> return a DTO. No business-rule conditionals live here — the
 * risk calculation happens inside Case.applyTriage (which calls the pure
 * calculateRiskLevel), and permission logic is entirely PermissionService's.
 * If this class ever grows an `if (riskLevel === ...)` branch, that's a
 * sign a rule leaked out of the domain layer.
 */
export class TriageService {
  constructor(
    private readonly caseRepository: CaseRepository,
    private readonly permissionService: PermissionService,
    private readonly closurePolicy: ClosurePolicy,
    private readonly auditService: AuditService,
  ) {}

  async recordTriage(
    caseId: string,
    user: AuthenticatedUser,
    input: TriageInput,
  ): Promise<CaseDetailDto> {
    this.permissionService.assertCan(user.role, 'triage');

    const caseEntity = await this.caseRepository.findById(caseId);
    if (!caseEntity) {
      throw new NotFoundError(`Case '${caseId}' not found.`);
    }

    const entry = caseEntity.applyTriage(input, user.id);
    await this.caseRepository.save(caseEntity);
    await this.auditService.record(entry);

    const evaluation = this.closurePolicy.evaluate(caseEntity);
    return toCaseDetailDto(caseEntity, evaluation);
  }
}
