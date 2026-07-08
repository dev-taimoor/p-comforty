import { Router } from 'express';

export function createHealthRouter(): Router {
  const router = Router();

  /**
   * @openapi
   * /health:
   *   get:
   *     summary: Liveness check
   *     tags: [Health]
   *     responses:
   *       200:
   *         description: Service is up
   */
  router.get('/', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  return router;
}
