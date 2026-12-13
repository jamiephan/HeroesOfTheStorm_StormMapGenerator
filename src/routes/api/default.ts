import type { FastifyPluginAsync } from 'fastify';
import defaultSettings from '../../defaultSettings/index.js';
import createLogger from '../../helpers/Logger.js';

const logger = createLogger('default-options');

const defaultRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get<{ Params: { option: string } }>('/:option', async (request, reply) => {
    const { option } = request.params;
    logger.info({ reqId: request.id, option }, 'Default options request received');
    if (Object.hasOwn(defaultSettings, option)) {
      logger.info({ reqId: request.id, option }, 'Serving default option');
      return defaultSettings[option as keyof typeof defaultSettings];
    }
    logger.warn({ reqId: request.id, option }, 'Invalid default option requested');
    return reply.callNotFound();
  });
};

export default defaultRoutes;
