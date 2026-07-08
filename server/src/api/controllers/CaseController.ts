import { Request, Response } from 'express';
import { CaseService } from '../../application/services/CaseService';
import { TriageService } from '../../application/services/TriageService';
import { ClosureService } from '../../application/services/ClosureService';
import { CaseQueryService } from '../../application/services/CaseQueryService';
import { getAuthenticatedUser } from '../middleware/auth';

/**
 * Thin by design: every method validates nothing, authorizes nothing,
 * enforces no business rule. It reads req.params/req.body (already
 * shape-validated by the validate.ts middleware chain), reads the
 * authenticated user via getAuthenticatedUser(req) (already populated by
 * attachUser), calls exactly one application service method, and
 * serializes whatever DTO comes back. No try/catch — errors propagate to
 * errorHandler via asyncHandler.
 */
export class CaseController {
  constructor(
    private readonly caseService: CaseService,
    private readonly triageService: TriageService,
    private readonly closureService: ClosureService,
    private readonly caseQueryService: CaseQueryService,
  ) {}

  list = async (_req: Request, res: Response): Promise<void> => {
    const cases = await this.caseQueryService.listCases();
    res.status(200).json(cases);
  };

  create = async (req: Request, res: Response): Promise<void> => {
    const summary = await this.caseService.createCase(getAuthenticatedUser(req), req.body);
    res.status(201).json(summary);
  };

  detail = async (req: Request, res: Response): Promise<void> => {
    const detail = await this.caseQueryService.getCaseDetail(req.params.id);
    res.status(200).json(detail);
  };

  triage = async (req: Request, res: Response): Promise<void> => {
    const detail = await this.triageService.recordTriage(req.params.id, getAuthenticatedUser(req), req.body);
    res.status(200).json(detail);
  };

  close = async (req: Request, res: Response): Promise<void> => {
    const detail = await this.closureService.closeCase(req.params.id, getAuthenticatedUser(req), req.body);
    res.status(200).json(detail);
  };

  recordInvestigation = async (req: Request, res: Response): Promise<void> => {
    const detail = await this.closureService.recordInvestigationOutcome(
      req.params.id,
      getAuthenticatedUser(req),
      req.body,
    );
    res.status(200).json(detail);
  };

  recordCorrectiveAction = async (req: Request, res: Response): Promise<void> => {
    const detail = await this.closureService.recordCorrectiveActionStatus(
      req.params.id,
      getAuthenticatedUser(req),
      req.body,
    );
    res.status(200).json(detail);
  };

  audit = async (req: Request, res: Response): Promise<void> => {
    const trail = await this.caseQueryService.getAuditTrail(req.params.id);
    res.status(200).json(trail);
  };

  closureHelper = async (req: Request, res: Response): Promise<void> => {
    const evaluation = await this.caseQueryService.getClosureEvaluation(req.params.id);
    res.status(200).json(evaluation);
  };
}
