import pino, { type Logger } from 'pino';

const PINO_LEVEL_TO_CLOUD_SEVERITY: Record<string, string> = {
  trace: 'DEBUG',
  debug: 'DEBUG',
  info: 'INFO',
  warn: 'WARNING',
  error: 'ERROR',
  fatal: 'CRITICAL',
};

export const rootLogger: Logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  formatters: {
    level(label, number) {
      return {
        level: number,
        severity: PINO_LEVEL_TO_CLOUD_SEVERITY[label] ?? 'DEFAULT',
      };
    },
  },
});

export default function createLogger(service: string): Logger {
  return rootLogger.child({ service });
}

export type { Logger };
