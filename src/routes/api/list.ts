import type { FastifyPluginAsync } from 'fastify';
import GithubAPI, { GithubAPITypes, type GithubAPIKey } from '../../helpers/GithubAPI.js';
import createLogger from '../../helpers/Logger.js';

const logger = createLogger('list');

const listRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get<{ Params: { type: string } }>('/:type', async (request, reply) => {
    const { type } = request.params;
    logger.info({ reqId: request.id, type }, 'List request received');
    if (Object.hasOwn(GithubAPITypes, type)) {
      const startTime = Date.now();
      try {
        const items = await GithubAPI(GithubAPITypes[type as GithubAPIKey]);
        logger.info(
          { reqId: request.id, type, count: items.length, durationMs: Date.now() - startTime },
          'List request completed',
        );
        return items;
      } catch (e: unknown) {
        logger.error({ err: e, reqId: request.id, type }, 'Failed to fetch list');
        throw e;
      }
    }
    logger.warn({ reqId: request.id, type }, 'Invalid list type requested');
    return reply.callNotFound();
  });
};

export default listRoutes;
