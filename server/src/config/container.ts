import { PermissionService } from '../domain/permissions/PermissionService';
import { ClosurePolicy } from '../domain/rules/ClosurePolicy';
import { MustBeTriagedRule } from '../domain/rules/rules/MustBeTriagedRule';
import { HighRiskRequiresReviewNoteRule } from '../domain/rules/rules/HighRiskRequiresReviewNoteRule';
import { InvestigationRequiresOutcomeRule } from '../domain/rules/rules/InvestigationRequiresOutcomeRule';
import { CorrectiveActionMustNotBeOpenRule } from '../domain/rules/rules/CorrectiveActionMustNotBeOpenRule';
import { InMemoryCaseRepository } from '../infrastructure/repositories/InMemoryCaseRepository';
import { InMemoryAuditRepository } from '../infrastructure/repositories/InMemoryAuditRepository';
import { CaseService } from '../application/services/CaseService';
import { TriageService } from '../application/services/TriageService';
import { ClosureService } from '../application/services/ClosureService';
import { CaseQueryService } from '../application/services/CaseQueryService';
import { AuditService } from '../application/services/AuditService';

export interface Container {
  readonly caseService: CaseService;
  readonly triageService: TriageService;
  readonly closureService: ClosureService;
  readonly caseQueryService: CaseQueryService;
  readonly auditService: AuditService;
}

/**
 * The ONLY file that changes when swapping in Mongo later: replace
 * InMemoryCaseRepository/InMemoryAuditRepository with Mongo-backed
 * implementations of the same CaseRepository/AuditRepository interfaces —
 * every service, controller, and test above this line is unaffected,
 * because they only ever depend on the port interfaces.
 *
 * No module-level singleton: this is a plain function, called once by
 * server.ts at boot. Nothing here is exported as a shared instance, so
 * tests can call createContainer() as many times as needed with zero
 * shared state between calls.
 */
export function createContainer(): Container {
  const caseRepository = new InMemoryCaseRepository();
  const auditRepository = new InMemoryAuditRepository();

  const permissionService = new PermissionService();
  const closurePolicy = new ClosurePolicy([
    new MustBeTriagedRule(),
    new HighRiskRequiresReviewNoteRule(),
    new InvestigationRequiresOutcomeRule(),
    new CorrectiveActionMustNotBeOpenRule(),
  ]);

  const auditService = new AuditService(auditRepository);
  const caseService = new CaseService(caseRepository, permissionService, auditService);
  const triageService = new TriageService(caseRepository, permissionService, closurePolicy, auditService);
  const closureService = new ClosureService(caseRepository, permissionService, closurePolicy, auditService);
  const caseQueryService = new CaseQueryService(caseRepository, closurePolicy, auditService);

  return { caseService, triageService, closureService, caseQueryService, auditService };
}
