import type { FastifyReply, FastifyRequest } from 'fastify';
import defaultSettings, { type LibOptionDefinition } from '../../defaultSettings/index.js';
import GithubAPI, { GithubAPITypes } from '../../helpers/GithubAPI.js';
import createLogger from '../../helpers/Logger.js';
import type { LibOptionInput, XMLFileInput } from '../../helpers/StormMapGenerator.js';
import createErrorResponse from '../../Model/Responses/Error.js';

const logger = createLogger('build-validation');
const libOptions = defaultSettings.libs;

export interface BuildRequestBody {
  name: string;
  map: string;
  ai: string;
  msg: string;
  mods: string[];
  xmlFiles: XMLFileInput[];
  trymode20: boolean;
  libsOptions: LibOptionInput[];
  gameString: string[];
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
      type: 'array',
      items: {
        type: 'string',
        pattern: '^(?:|[\\x20-\\x7E]+=.*)$',
      },
    },
  },
} as const;

const getLibsOptionsByName = (name: string): LibOptionDefinition | false => {
  for (const section of libOptions) {
    for (const lib of section.libraries) {
      for (const option of lib.options) {
        if (option.name === name) {
          return option;
        }
      }
    }
  }
  return false;
};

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
    const defaultData = getLibsOptionsByName(option.name);
    if (defaultData === false) {
      await fail('LibOptions contains invalid variable key');
      return;
    }
    if (defaultData.default === option.value) {
      await fail(`The value of ${defaultData.name} is same as default.`);
      return;
    }
    if (typeof defaultData.default !== typeof option.value) {
      await fail(`The type of ${defaultData.name} must be ${typeof defaultData.default}.`);
      return;
    }
  }

  logger.info({ reqId: request.id, name: body.name }, 'Build params validation succeeded');
  body.name = `${body.name.replace(/\.stormmap/gi, '')}.stormmap`;
}
