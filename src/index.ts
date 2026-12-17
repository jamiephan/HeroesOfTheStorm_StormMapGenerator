import { existsSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import fastifyStatic from '@fastify/static';
import Fastify, { type FastifyError } from 'fastify';
import { rootLogger } from './helpers/Logger.js';
import createErrorResponse from './Model/Responses/Error.js';
import buildRoutes from './routes/api/build.js';
import defaultRoutes from './routes/api/default.js';
import listRoutes from './routes/api/list.js';
import templatesRoutes from './routes/api/templates.js';

if (existsSync('.env')) {
  process.loadEnvFile('.env');
}

export async function buildApp() {
  const app = Fastify({
    loggerInstance: rootLogger,
    bodyLimit: 50 * 1024 * 1024,
    ajv: {
      customOptions: {
        coerceTypes: false,
        removeAdditional: false,
      },
    },
  });

  app.setErrorHandler((error: FastifyError, request, reply) => {
    if (error.validation) {
      request.log.warn(
        {
          err: error,
          method: request.method,
          url: request.url,
          validation: error.validation,
        },
        'Request validation failed',
      );
      return reply.code(406).send(createErrorResponse(error.message));
    }
    const statusCode = error.statusCode ?? 500;
    if (statusCode >= 500) {
      request.log.error(
        {
          err: error,
          method: request.method,
          url: request.url,
          statusCode,
        },
        'Unhandled server error',
      );
      // Full details are logged above; never expose internal error text to clients.
      return reply.code(statusCode).send(createErrorResponse('Internal server error'));
    } else {
      request.log.warn(
        {
          err: error,
          method: request.method,
          url: request.url,
          statusCode,
        },
        'Request error',
      );
    }
    return reply.code(statusCode).send(createErrorResponse(error.message));
  });

  await app.register(fastifyStatic, {
    root: path.resolve('public'),
  });

  await app.register(listRoutes, { prefix: '/api/list' });
  await app.register(templatesRoutes, { prefix: '/api/templates' });
  await app.register(defaultRoutes, { prefix: '/api/default' });
  await app.register(buildRoutes, { prefix: '/api/build' });

  // Redirect everything back to "/", the webapp interface
  app.setNotFoundHandler((request, reply) => {
    request.log.info(
      { method: request.method, url: request.url },
      'Route not found, redirecting to /',
    );
    return reply.redirect('/');
  });

  return app;
}

const isEntrypoint =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isEntrypoint) {
  const port = Number(process.env.PORT) || 8080;
  const app = await buildApp();
  await app.listen({ port, host: '0.0.0.0' });
  rootLogger.info({ port }, `Server listening on port ${port}`);
}
