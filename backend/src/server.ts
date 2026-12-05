import { createApp } from './app.js';
import { createContainer } from './config/container.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { connectDatabase, disconnectDatabase } from './config/prisma.js';

async function bootstrap(): Promise<void> {
  const container = createContainer();

  await connectDatabase();

  const app = createApp(container);
  const server = app.listen(env.PORT, () => {
    logger.info({ port: env.PORT, environment: env.NODE_ENV }, 'server.started');
  });
  container.decartTrials.attach(server);

  // Background GC for try-on: reaps stuck jobs and collects orphaned assets.
  let gcTimer: NodeJS.Timeout | null = null;
  if (env.TRY_ON_ENABLED) {
    const runGc = () => {
      void container.tryOnService
        .reapStaleJobs()
        .then((reaped) =>
          container.tryOnService.gcAssets().then((collected) => ({ reaped, collected })),
        )
        .then(({ reaped, collected }) => {
          if (reaped > 0 || collected > 0) {
            logger.info({ reaped, collected }, 'tryon.gc.tick');
          }
        })
        .catch((error: unknown) => {
          logger.warn({ err: error }, 'tryon.gc.failed');
        });
    };
    gcTimer = setInterval(runGc, 60_000);
    gcTimer.unref();
    // First pass shortly after boot so a restart does not leave stuck jobs forever.
    setTimeout(runGc, 5_000).unref();
  }

  const shutdown = (signal: string): void => {
    logger.info({ signal }, 'server.shutting_down');
    if (gcTimer) clearInterval(gcTimer);
    container.decartTrials.close();
    server.close((error) => {
      void disconnectDatabase().then(() => {
        if (error) {
          logger.fatal({ err: error }, 'server.shutdown_error');
          process.exit(1);
        }
        logger.info({ signal }, 'server.stopped');
        process.exit(0);
      });
    });
    // Hard exit if graceful shutdown stalls (e.g. open keep-alive sockets).
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  process.on('unhandledRejection', (reason) => {
    logger.error({ err: reason }, 'unhandled_rejection');
  });

  process.on('uncaughtException', (error) => {
    logger.fatal({ err: error }, 'uncaught_exception');
    process.exit(1);
  });
}

bootstrap().catch((error: unknown) => {
  logger.fatal({ err: error }, 'server.bootstrap_failed');
  process.exit(1);
});
