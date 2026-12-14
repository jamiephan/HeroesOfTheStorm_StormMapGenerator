import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FastifyPluginAsync } from 'fastify';
import defaultSettings from '../../defaultSettings/index.js';
import { type GameStringLocale, isGameStringLocale } from '../../helpers/gameStrings.js';
import createLogger from '../../helpers/Logger.js';

const logger = createLogger('default-options');
const GAME_STRINGS_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../defaultSettings/gameStrings',
);
const gameStringsCache = new Map<GameStringLocale, string>();

const defaultRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get<{ Params: { locale: string } }>(
    '/gamestrings/:locale',
    async (request, reply) => {
      const localeLower = request.params.locale.toLowerCase();
      if (!isGameStringLocale(localeLower)) {
        logger.warn(
          { reqId: request.id, locale: request.params.locale },
          'Invalid gamestrings locale requested',
        );
        return reply.callNotFound();
      }

      let content = gameStringsCache.get(localeLower);
      if (content === undefined) {
        const filePath = path.join(GAME_STRINGS_DIR, `${localeLower}.txt`);
        if (existsSync(filePath)) {
          content = await readFile(filePath, { encoding: 'utf-8' });
          gameStringsCache.set(localeLower, content);
        } else {
          content = '';
        }
      }

      reply.header('Cache-Control', 'public, max-age=3600');
      reply.type('text/plain; charset=utf-8');
      return content;
    },
  );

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
