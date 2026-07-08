type LogMeta = Record<string, unknown>;

function write(level: 'info' | 'error', event: string, meta?: LogMeta): void {
  const line = JSON.stringify({
    level,
    event,
    timestamp: new Date().toISOString(),
    ...meta,
  });
  if (level === 'error') {
    console.error(line);
  } else {
    console.log(line);
  }
}

/**
 * Minimal structured logger. Implementation is just console + JSON at this
 * scope — the interface (info/error taking an event name + metadata) is
 * what matters, so swapping in Pino/Winston later means changing this one
 * file, not every call site.
 */
export const logger = {
  info: (event: string, meta?: LogMeta) => write('info', event, meta),
  error: (event: string, meta?: LogMeta) => write('error', event, meta),
};
