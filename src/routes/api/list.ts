import type { FastifyPluginAsync } from 'fastify';
import GithubAPI, { GithubAPITypes, type GithubAPIKey } from '../../helpers/GithubAPI.js';
import createLogger from '../../helpers/Logger.js';

const logger = createLogger('list');

const listRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get<{ Params: { type: string } }>('/:type', async (request, reply) => {
    logger.debug('Request to List');
    const { type } = request.params;
    if (Object.hasOwn(GithubAPITypes, type)) {
      logger.debug(`Valid List: ${type}`);
      return GithubAPI(GithubAPITypes[type as GithubAPIKey]);
    }
    logger.warn(`Not a valid list${type}`);
    return reply.callNotFound();
  });
};

export default listRoutes;
