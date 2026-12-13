import type { FastifyPluginAsync } from 'fastify';
import createLogger from '../../helpers/Logger.js';
import templates from '../../templates/index.js';

const logger = createLogger('templates');

const templatesRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get<{ Params: { filetype: string } }>('/:filetype', async (request, reply) => {
    logger.debug('Request to templates');
    const { filetype } = request.params;
    if (Object.hasOwn(templates, filetype)) {
      logger.debug(`Valid Template: ${filetype}`);
      return templates[filetype as keyof typeof templates];
    }
    logger.warn(`Invalid Template: ${filetype}`);
    return reply.callNotFound();
  });
};

export default templatesRoutes;
