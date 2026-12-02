/**
 * Structured logging.
 *
 * Pino emits JSON logs which are greppable, machine-readable and ready for
 * ingestion by monitoring tools (Loki, Datadog, CloudWatch, ...). In
 * development we pretty-print; in production we emit raw JSON.
 */
import { randomUUID } from 'node:crypto';

import pino, { type Logger } from 'pino';
import { pinoHttp, type HttpLogger } from 'pino-http';

import { env, isProduction } from './env.js';

export const logger: Logger = pino({
  name: 'threadiq-backend',
  level: env.LOG_LEVEL,
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'res.headers["set-cookie"]',
      '*.password',
      '*.passwordHash',
      '*.refreshToken',
      '*.token',
      'body.password',
      'body.refreshToken',
      'body.token',
    ],
    censor: '[REDACTED]',
  },
  base: {
    service: 'threadiq-backend',
    environment: env.NODE_ENV,
  },
  ...(isProduction
    ? {}
    : {
        transport: {
          target: 'pino-pretty',
          options: {
            colorize: true,
            translateTime: 'SYS:HH:MM:ss',
            ignore: 'pid,hostname',
          },
        },
      }),
});

/**
 * HTTP request logging middleware. Attaches a request id (client-provided via
 * `X-Request-Id` or generated) used for correlation across logs and errors.
 */
export const httpLogger: HttpLogger = pinoHttp({
  logger,
  genReqId: (req, res) => {
    const headerId = req.headers['x-request-id'];
    const id = typeof headerId === 'string' && headerId.length > 0 ? headerId : randomUUID();
    res.setHeader('X-Request-Id', id);
    return id;
  },
  customLogLevel: (_req, res, error) => {
    if (error) return 'error';
    if (res.statusCode >= 500) return 'error';
    if (res.statusCode >= 400) return 'warn';
    return 'info';
  },
  serializers: {
    req: (req) => ({
      id: req.id,
      method: req.method,
      url: req.url,
      ip: req.ip,
    }),
  },
});

export type { Logger, HttpLogger };
