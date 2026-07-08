import { Router } from 'express';
import { CaseController } from '../controllers/CaseController';
import { requireRole } from '../middleware/auth';
import { validateBody, validateParams } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';
import {
  caseIdParamSchema,
  createCaseSchema,
  triageSchema,
  investigationSchema,
  correctiveActionSchema,
  closeCaseSchema,
} from '../validators/caseValidators';

/**
 * @openapi
 * components:
 *   parameters:
 *     CaseId:
 *       name: id
 *       in: path
 *       required: true
 *       schema:
 *         type: string
 */
export function createCasesRouter(controller: CaseController): Router {
  const router = Router();

  /**
   * @openapi
   * /cases:
   *   get:
   *     summary: List all cases (summary view)
   *     tags: [Cases]
   *     responses:
   *       200:
   *         description: Array of case summaries
   */
  router.get('/', asyncHandler(controller.list));

  /**
   * @openapi
   * /cases:
   *   post:
   *     summary: Report a new case (ComplianceManager only)
   *     tags: [Cases]
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required: [title, description, reportedBy]
   *             properties:
   *               title: { type: string }
   *               description: { type: string }
   *               reportedBy: { type: string }
   *     responses:
   *       201: { description: Case created }
   *       400: { description: Request body failed validation }
   *       403: { description: Role not permitted to create a case }
   */
  router.post(
    '/',
    requireRole('ComplianceManager'),
    validateBody(createCaseSchema),
    asyncHandler(controller.create),
  );

  /**
   * @openapi
   * /cases/{id}:
   *   get:
   *     summary: Get full case detail, including the closure evaluation
   *     tags: [Cases]
   *     parameters:
   *       - $ref: '#/components/parameters/CaseId'
   *     responses:
   *       200: { description: Case detail }
   *       404: { description: Case not found }
   */
  router.get('/:id', validateParams(caseIdParamSchema), asyncHandler(controller.detail));

  /**
   * @openapi
   * /cases/{id}/triage:
   *   post:
   *     summary: Record a triage decision (ComplianceManager only)
   *     tags: [Cases]
   *     parameters:
   *       - $ref: '#/components/parameters/CaseId'
   *     responses:
   *       200: { description: Updated case detail }
   *       403: { description: Role not permitted to triage }
   *       404: { description: Case not found }
   *       409: { description: Case is already closed }
   */
  router.post(
    '/:id/triage',
    requireRole('ComplianceManager'),
    validateParams(caseIdParamSchema),
    validateBody(triageSchema),
    asyncHandler(controller.triage),
  );

  /**
   * @openapi
   * /cases/{id}/close:
   *   post:
   *     summary: Close a case if closure rules allow it (ComplianceManager only)
   *     tags: [Cases]
   *     parameters:
   *       - $ref: '#/components/parameters/CaseId'
   *     responses:
   *       200: { description: Closed case detail }
   *       403: { description: Role not permitted to close }
   *       404: { description: Case not found }
   *       422: { description: Closure blocked - response body includes blockers }
   */
  router.post(
    '/:id/close',
    requireRole('ComplianceManager'),
    validateParams(caseIdParamSchema),
    validateBody(closeCaseSchema),
    asyncHandler(controller.close),
  );

  /**
   * @openapi
   * /cases/{id}/investigation:
   *   patch:
   *     summary: Record an investigation outcome (ComplianceManager only)
   *     tags: [Cases]
   *     parameters:
   *       - $ref: '#/components/parameters/CaseId'
   *     responses:
   *       200: { description: Updated case detail }
   */
  router.patch(
    '/:id/investigation',
    requireRole('ComplianceManager'),
    validateParams(caseIdParamSchema),
    validateBody(investigationSchema),
    asyncHandler(controller.recordInvestigation),
  );

  /**
   * @openapi
   * /cases/{id}/corrective-action:
   *   patch:
   *     summary: Update corrective action status (ComplianceManager only)
   *     tags: [Cases]
   *     parameters:
   *       - $ref: '#/components/parameters/CaseId'
   *     responses:
   *       200: { description: Updated case detail }
   */
  router.patch(
    '/:id/corrective-action',
    requireRole('ComplianceManager'),
    validateParams(caseIdParamSchema),
    validateBody(correctiveActionSchema),
    asyncHandler(controller.recordCorrectiveAction),
  );

  /**
   * @openapi
   * /cases/{id}/audit:
   *   get:
   *     summary: Get the audit trail for a case, oldest entry first
   *     tags: [Cases]
   *     parameters:
   *       - $ref: '#/components/parameters/CaseId'
   *     responses:
   *       200: { description: Array of audit entries }
   *       404: { description: Case not found }
   */
  router.get('/:id/audit', validateParams(caseIdParamSchema), asyncHandler(controller.audit));

  /**
   * @openapi
   * /cases/{id}/closure-helper:
   *   get:
   *     summary: Explain whether a case is ready to close, and why not if blocked
   *     tags: [Cases]
   *     parameters:
   *       - $ref: '#/components/parameters/CaseId'
   *     responses:
   *       200: { description: "{ canClose: boolean, blockers: string[] }" }
   *       404: { description: Case not found }
   */
  router.get(
    '/:id/closure-helper',
    validateParams(caseIdParamSchema),
    asyncHandler(controller.closureHelper),
  );

  return router;
}
