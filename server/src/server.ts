import { createApp } from './api/app';
import { createContainer } from './config/container';
import { env } from './config/env';
import { logger } from './infrastructure/logging/logger';

/**
 * Process-level safety net: without these, an unhandled promise rejection
 * or a thrown error outside Express's request cycle (e.g. in a timer, or
 * a bug in a library) crashes the process with no structured log line at
 * all, or worse, leaves it running in an unknown state. Log with context,
 * then exit — a process manager (systemd, Docker, PM2) is responsible for
 * restarting it, not this process pretending it's still healthy.
 */
process.on('unhandledRejection', (reason) => {
  logger.error('unhandled_rejection', {
    message: reason instanceof Error ? reason.message : String(reason),
    stack: reason instanceof Error ? reason.stack : undefined,
  });
  process.exit(1);
});

process.on('uncaughtException', (error) => {
  logger.error('uncaught_exception', { message: error.message, stack: error.stack });
  process.exit(1);
});

const container = createContainer();
const app = createApp(container);

app.listen(env.port, () => {
  logger.info('server_started', { port: env.port });
});
