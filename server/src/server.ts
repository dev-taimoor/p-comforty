import { createApp } from './api/app';
import { createContainer } from './config/container';
import { logger } from './infrastructure/logging/logger';

const PORT = Number(process.env.PORT) || 4000;

const container = createContainer();
const app = createApp(container);

app.listen(PORT, () => {
  logger.info('server_started', { port: PORT });
});
