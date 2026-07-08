import { Case } from '../../domain/case/Case';
import { AuditEntry } from '../../domain/case/AuditEntry';
import { AuthenticatedUser } from '../../domain/permissions/AuthenticatedUser';
import { PermissionService } from '../../domain/permissions/PermissionService';
import { CaseRepository } from '../ports/CaseRepository';
import { AuditService } from './AuditService';
import { CreateCaseInput, CaseSummaryDto } from '../dto/CaseDto';
import { toCaseSummaryDto } from '../mappers/caseMapper';

/**
 * Owns case creation only — a separate class from CaseQueryService (reads)
 * and TriageService/ClosureService (the triage/closure command path),
 * because "report a new case" shares no lifecycle logic with any of those.
 *
 * Case.report() has no invariant to protect at creation time (nothing can
 * go wrong reporting an incident — invariants start mattering once triage
 * and closure rules apply), so unlike the other command methods it doesn't
 * return an AuditEntry itself. The audit fact is constructed here instead.
 * This is a deliberate asymmetry, not an inconsistency: not every state
 * change carries equal invariant weight.
 */
export class CaseService {
  constructor(
    private readonly caseRepository: CaseRepository,
    private readonly permissionService: PermissionService,
    private readonly auditService: AuditService,
  ) {}

  async createCase(user: AuthenticatedUser, input: CreateCaseInput): Promise<CaseSummaryDto> {
    this.permissionService.assertCan(user.role, 'create');

    const caseEntity = Case.report({
      title: input.title,
      description: input.description,
      reportedBy: input.reportedBy,
    });

    await this.caseRepository.save(caseEntity);

    await this.auditService.record(
      AuditEntry.create({
        caseId: caseEntity.id,
        action: 'CaseReported',
        performedBy: user.id,
        summary: `Case reported: ${caseEntity.title}.`,
      }),
    );

    return toCaseSummaryDto(caseEntity);
  }
}
