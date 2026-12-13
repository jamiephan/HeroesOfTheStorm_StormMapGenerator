import pino, { type Logger } from 'pino';

export const rootLogger: Logger = pino({
  level: process.env.LOG_LEVEL || 'info',
});

export default function createLogger(service: string): Logger {
  return rootLogger.child({ service });
}

export type { Logger };
