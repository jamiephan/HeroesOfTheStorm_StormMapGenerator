import type { FastifyPluginAsync } from 'fastify';
import createLogger from '../../helpers/Logger.js';
import templates from '../../templates/index.js';

const logger = createLogger('templates');

const templatesRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get<{ Params: { filetype: string } }>('/:filetype', async (request, reply) => {
    const { filetype } = request.params;
    logger.info({ reqId: request.id, filetype }, 'Templates request received');
    if (Object.hasOwn(templates, filetype)) {
      logger.info({ reqId: request.id, filetype }, 'Serving template');
      return templates[filetype as keyof typeof templates];
    }
    logger.warn({ reqId: request.id, filetype }, 'Invalid template filetype requested');
    return reply.callNotFound();
  });
};

export default templatesRoutes;
