import type { FastifyReply, FastifyRequest } from 'fastify';
import { getLibOptionByName } from '../../defaultSettings/index.js';
import { validateLibOptionValue } from '../../helpers/galaxyFormat.js';
import {
  GAME_STRING_LINE_PATTERN,
  GAME_STRING_LOCALES,
  type GameStringInput,
} from '../../helpers/gameStrings.js';
import GithubAPI, { GithubAPITypes } from '../../helpers/GithubAPI.js';
import createLogger from '../../helpers/Logger.js';
import type { LibOptionInput, XMLFileInput } from '../../helpers/StormMapGenerator.js';
import createErrorResponse from '../../Model/Responses/Error.js';

const logger = createLogger('build-validation');

const gameStringLinesSchema = {
  type: 'array',
  items: {
    type: 'string',
    pattern: GAME_STRING_LINE_PATTERN,
  },
} as const;

const gameStringLocaleProperties = Object.fromEntries(
  GAME_STRING_LOCALES.map((locale) => [locale, gameStringLinesSchema]),
);

export interface BuildRequestBody {
  name: string;
  map: string;
  ai: string;
  msg: string;
  mods: string[];
  xmlFiles: XMLFileInput[];
  trymode20: boolean;
  libsOptions: LibOptionInput[];
  gameString: GameStringInput;
}

export const buildBodySchema = {
  type: 'object',
  additionalProperties: false,
  required: [
    'name',
    'trymode20',
    'map',
    'ai',
    'msg',
    'mods',
    'xmlFiles',
    'libsOptions',
    'gameString',
  ],
  properties: {
    name: {
      type: 'string',
      maxLength: 255,
      pattern: '^[\\x20-\\x7E]*\\.[sS][tT][oO][rR][mM][mM][aA][pP]$',
    },
    trymode20: {
      type: 'boolean',
    },
    map: {
      type: 'string',
    },
    ai: {
      type: 'string',
    },
    msg: {
      type: 'string',
      pattern: '^[\\x20-\\x7E]*$',
    },
    mods: {
      type: 'array',
      items: { type: 'string' },
    },
    xmlFiles: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['name', 'content'],
        properties: {
          name: {
            type: 'string',
            pattern: '^[\\x20-\\x7E]*\\.[xX][mM][lL]$',
          },
          content: {
            type: 'string',
          },
        },
      },
    },
    libsOptions: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['name', 'value'],
        properties: {
          name: { type: 'string' },
          value: {
            anyOf: [{ type: 'boolean' }, { type: 'number' }, { type: 'string' }],
          },
        },
      },
    },
    gameString: {
      anyOf: [
        gameStringLinesSchema,
        {
          type: 'object',
          additionalProperties: false,
          properties: gameStringLocaleProperties,
        },
      ],
    },
  },
} as const;

export async function validateBuildParamsDynamic(
  request: FastifyRequest<{ Body: BuildRequestBody }>,
  reply: FastifyReply,
): Promise<void> {
  const body = request.body;
  logger.info(
    {
      reqId: request.id,
      name: body.name,
      map: body.map,
      ai: body.ai,
      trymode20: body.trymode20,
      modsCount: body.mods.length,
      xmlFilesCount: body.xmlFiles.length,
      libsOptionsCount: body.libsOptions.length,
    },
    'Validating build params',
  );

  let trymode20Maps: string[];
  let officialMaps: string[];
  let aiList: string[];
  let modsList: string[];
  try {
    [trymode20Maps, officialMaps, aiList, modsList] = await Promise.all([
      GithubAPI(GithubAPITypes.trymode20),
      GithubAPI(GithubAPITypes.maps),
      GithubAPI(GithubAPITypes.ai),
      GithubAPI(GithubAPITypes.mods),
    ]);
  } catch (e: unknown) {
    logger.error(
      { err: e, reqId: request.id, name: body.name, map: body.map, ai: body.ai },
      'Failed to fetch GitHub metadata during build validation',
    );
    throw e;
  }

  const fail = (message: string) => {
    logger.warn({ reqId: request.id, reason: message }, 'Build params validation failed');
    return reply.code(406).send(createErrorResponse(message));
  };

  if (body.trymode20) {
    if (!trymode20Maps.includes(body.map)) {
      await fail(`Try Mode 2.0 Map name should be one of: ${trymode20Maps.join(', ')}`);
      return;
    }
    if (body.ai !== 'none') {
      await fail('When "trymode20" is true, "ai" option must set to "none".');
      return;
    }
  } else {
    if (!officialMaps.includes(body.map)) {
      await fail(`Map name should be one of: ${officialMaps.join(', ')}`);
      return;
    }
    if (body.ai !== 'none' && !aiList.includes(body.ai)) {
      await fail(`AI Composition should be one of: ${aiList.join(', ')}`);
      return;
    }
  }

  for (const mod of body.mods) {
    if (!modsList.includes(mod)) {
      await fail(`Mods name should be one of: ${modsList.join(', ')}`);
      return;
    }
  }

  const seenXmlNames = new Set<string>();
  for (const xmlFile of body.xmlFiles) {
    const key = xmlFile.name.toLowerCase();
    if (seenXmlNames.has(key)) {
      await fail(`"xmlFiles" contains duplicate file name "${xmlFile.name}"`);
      return;
    }
    seenXmlNames.add(key);
  }

  for (const option of body.libsOptions) {
    const defaultData = getLibOptionByName(option.name);
    if (!defaultData) {
      await fail('LibOptions contains invalid variable key');
      return;
    }
    if (defaultData.default === option.value) {
      await fail(`The value of ${defaultData.name} is same as default.`);
      return;
    }
    const validationError = validateLibOptionValue(defaultData.type, option.value);
    if (validationError !== null) {
      await fail(`The value of ${defaultData.name} ${validationError}.`);
      return;
    }
  }

  logger.info({ reqId: request.id, name: body.name }, 'Build params validation succeeded');
  body.name = `${body.name.replace(/\.stormmap/gi, '')}.stormmap`;
}
