import type { FastifyPluginAsync } from 'fastify';
import { getMapLocalPath, getModsLocalPath } from '../../helpers/GetFileLocalPath.js';
import createLogger from '../../helpers/Logger.js';
import StormMapGenerator, { type LocalModPath } from '../../helpers/StormMapGenerator.js';
import {
  buildBodySchema,
  type BuildRequestBody,
  validateBuildParamsDynamic,
} from '../../middleware/validation/validateBuildParams.js';
import createErrorResponse from '../../Model/Responses/Error.js';

const logger = createLogger('build');

const buildRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.post<{ Body: BuildRequestBody }>(
    '/',
    {
      schema: {
        body: buildBodySchema,
      },
      preHandler: validateBuildParamsDynamic,
    },
    async (request, reply) => {
      const { name, map, ai, msg, mods, xmlFiles, trymode20, libsOptions, gameString } =
        request.body;

      let localTemplateMapPath: string;

      try {
        localTemplateMapPath = await getMapLocalPath(trymode20, map, ai);
        logger.debug(`Local Template Map: ${localTemplateMapPath}`);
      } catch (e: unknown) {
        const message = e instanceof Error ? e.message : String(e);
        logger.error(`Error localTemplateMapPath: ${message}`);
        return reply.code(500).send(createErrorResponse('Error when loading template map'));
      }

      const localModsPathMapping: LocalModPath[] = [];
      try {
        const localModsPath = await Promise.all(
          mods.map(async (mod) => {
            logger.debug(`Loading Mods: ${mod}`);
            return getModsLocalPath(mod);
          }),
        );

        logger.debug({ localModsPath }, 'Local Mods Paths Array');
        for (let i = 0; i < mods.length; i++) {
          localModsPathMapping.push({ name: mods[i], path: localModsPath[i] });
        }
      } catch (e: unknown) {
        const message = e instanceof Error ? e.message : String(e);
        logger.error(`Error localModsPath: ${message}`);
        return reply.code(500).send(createErrorResponse('Error when loading mods'));
      }

      try {
        const stormMap = new StormMapGenerator(
          name,
          msg,
          localModsPathMapping,
          localTemplateMapPath,
          xmlFiles,
          libsOptions,
          gameString,
        );
        logger.info(`Generating Map: ${name}`);
        const mapBinary = await stormMap.get();
        logger.info(`Generated ${name}. Size: ${Buffer.byteLength(mapBinary)}`);

        reply.header('Cache-Control', 'no-cache');
        reply.header(
          'Content-Disposition',
          `attachment; filename="${encodeURIComponent(name)}"; filename*=UTF-8''${encodeURIComponent(name)}`,
        );
        reply.type('application/octet-stream');

        return reply.send(mapBinary);
      } catch (e: unknown) {
        const message = e instanceof Error ? e.message : String(e);
        logger.error(`Error StormMapGenerator: ${message}`);
        return reply.code(500).send(createErrorResponse('Error when generating the map'));
      }
    },
  );
};

export default buildRoutes;
