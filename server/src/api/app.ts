import express, { Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { Container } from '../config/container';
import { env } from '../config/env';
import { createApiRouter } from './routes';
import { createHealthRouter } from './routes/health.routes';
import { CaseController } from './controllers/CaseController';
import { attachUser } from './middleware/auth';
import { requestLogger } from './middleware/requestLogger';
import { errorHandler } from './middleware/errorHandler';

/**
 * Takes a Container explicitly rather than constructing one internally —
 * no hidden default, no module-level app instance. server.ts builds a
 * container and calls this once; a future supertest suite builds its own
 * container (optionally with seeded/faked services) and calls this too,
 * fully isolated from any other test — including this function's rate
 * limiter, whose in-memory counter is scoped to the single instance
 * created here, not shared across app instances/tests.
 *
 * Middleware order matters: helmet (security headers) -> cors (restricted
 * to CLIENT_ORIGIN, not the '*' default) -> json body parsing ->
 * requestLogger (every request gets a correlation id before anything else
 * runs) -> /health mounted BEFORE attachUser (a liveness probe has no
 * identity to send — an uptime checker or load balancer isn't a Manager/
 * Auditor/Viewer) and BEFORE the rate limiter (a health check firing every
 * few seconds from a load balancer shouldn't count against an abuse
 * limit) -> attachUser -> rate limiter -> case routes (which need identity
 * for requireRole checks) -> errorHandler (must be last; Express
 * identifies error middleware by its 4-argument signature).
 */
export function createApp(container: Container): Express {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: env.clientOrigin }));
  app.use(express.json());
  app.use(requestLogger);

  app.use('/api/health', createHealthRouter());

  app.use(attachUser);

  const apiRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use('/api', apiRateLimiter);

  const controller = new CaseController(
    container.caseService,
    container.triageService,
    container.closureService,
    container.caseQueryService,
  );

  app.use('/api', createApiRouter(controller));

  app.use(errorHandler);

  return app;
}
