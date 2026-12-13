import type { FastifyPluginAsync } from 'fastify';
import defaultSettings from '../../defaultSettings/index.js';
import createLogger from '../../helpers/Logger.js';

const logger = createLogger('default-options');

const defaultRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get<{ Params: { option: string } }>('/:option', async (request, reply) => {
    logger.debug('Request to default options');
    const { option } = request.params;
    if (Object.hasOwn(defaultSettings, option)) {
      logger.debug(`Valid Option: ${option}`);
      return defaultSettings[option as keyof typeof defaultSettings];
    }
    logger.warn(`Invalid Option: ${option}`);
    return reply.callNotFound();
  });
};

export default defaultRoutes;
