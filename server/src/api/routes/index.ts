import { Router } from 'express';
import { CaseController } from '../controllers/CaseController';
import { createCasesRouter } from './cases.routes';

/**
 * /health is intentionally not mounted here — it's registered directly in
 * api/app.ts, BEFORE the attachUser middleware, since a liveness probe has
 * no user identity to send. Every route in this router runs after
 * attachUser and can rely on req.user being populated.
 */
export function createApiRouter(caseController: CaseController): Router {
  const router = Router();
  router.use('/cases', createCasesRouter(caseController));
  return router;
}
