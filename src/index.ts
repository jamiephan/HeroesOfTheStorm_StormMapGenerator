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
      },
    },
  });

  app.setErrorHandler((error: FastifyError, _request, reply) => {
    if (error.validation) {
      return reply.code(406).send(createErrorResponse(error.message));
    }
    const statusCode = error.statusCode ?? 500;
    return reply.code(statusCode).send(createErrorResponse(error.message));
  });

  await app.register(fastifyStatic, {
    root: path.resolve('public'),
  });

  await app.register(listRoutes, { prefix: '/list' });
  await app.register(templatesRoutes, { prefix: '/templates' });
  await app.register(defaultRoutes, { prefix: '/default' });
  await app.register(buildRoutes, { prefix: '/build' });

  // Redirect everything back to "/", the webapp interface
  app.setNotFoundHandler((_request, reply) => {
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
  console.log(`Server Listening on Port ${port}`);
}
