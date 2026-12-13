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
      const startTime = Date.now();

      logger.info(
        {
          reqId: request.id,
          name,
          map,
          ai,
          trymode20,
          mods,
          xmlFilesCount: xmlFiles.length,
          libsOptionsCount: libsOptions.length,
          gameStringCount: gameString.length,
        },
        'Build request received',
      );

      let localTemplateMapPath: string;

      try {
        const mapLoadStart = Date.now();
        localTemplateMapPath = await getMapLocalPath(trymode20, map, ai);
        logger.info(
          {
            reqId: request.id,
            localTemplateMapPath,
            durationMs: Date.now() - mapLoadStart,
          },
          'Loaded template map',
        );
      } catch (e: unknown) {
        logger.error(
          { err: e, reqId: request.id, name, map, ai, trymode20 },
          'Error loading template map',
        );
        return reply.code(500).send(createErrorResponse('Error when loading template map'));
      }

      const localModsPathMapping: LocalModPath[] = [];
      try {
        const modsLoadStart = Date.now();
        const localModsPath = await Promise.all(
          mods.map(async (mod) => {
            logger.info({ reqId: request.id, mod }, 'Loading mod');
            return getModsLocalPath(mod);
          }),
        );

        for (let i = 0; i < mods.length; i++) {
          localModsPathMapping.push({ name: mods[i], path: localModsPath[i] });
        }
        if (mods.length > 0) {
          logger.info(
            {
              reqId: request.id,
              modsCount: localModsPathMapping.length,
              durationMs: Date.now() - modsLoadStart,
            },
            'Loaded mods',
          );
        }
      } catch (e: unknown) {
        logger.error({ err: e, reqId: request.id, name, mods }, 'Error loading mods');
        return reply.code(500).send(createErrorResponse('Error when loading mods'));
      }

      try {
        const generateStart = Date.now();
        const stormMap = new StormMapGenerator(
          name,
          msg,
          localModsPathMapping,
          localTemplateMapPath,
          xmlFiles,
          libsOptions,
          gameString,
        );
        logger.info({ reqId: request.id, name }, 'Generating map');
        const mapBinary = await stormMap.get();
        logger.info(
          {
            reqId: request.id,
            name,
            sizeBytes: Buffer.byteLength(mapBinary),
            generateDurationMs: Date.now() - generateStart,
            totalDurationMs: Date.now() - startTime,
          },
          'Generated map successfully',
        );

        reply.header('Cache-Control', 'no-cache');
        reply.header(
          'Content-Disposition',
          `attachment; filename="${encodeURIComponent(name)}"; filename*=UTF-8''${encodeURIComponent(name)}`,
        );
        reply.type('application/octet-stream');

        return reply.send(mapBinary);
      } catch (e: unknown) {
        logger.error(
          {
            err: e,
            reqId: request.id,
            name,
            map,
            ai,
            trymode20,
            localTemplateMapPath,
            modsCount: localModsPathMapping.length,
          },
          'Error generating map in StormMapGenerator',
        );
        return reply.code(500).send(createErrorResponse('Error when generating the map'));
      }
    },
  );
};

export default buildRoutes;
