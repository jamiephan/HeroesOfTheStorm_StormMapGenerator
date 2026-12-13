import cacheDatabase from './CacheDatabase.js';
import host from './GithubAPIHost.js';
import createLogger from './Logger.js';
import tutorialMaps from './TutorialMaps.js';

const logger = createLogger('GitHub API');

interface GitHubContentItem {
  name: string;
}

interface GitHubRelease {
  assets: Array<{ name: string }>;
}

export interface GithubAPIType {
  name: string;
  url: string;
  parser: (data: unknown) => string[];
}

export const GithubAPITypes = {
  maps: {
    name: 'maps',
    url: `https://${host}/repos/jamiephan/HeroesOfTheStorm_S2MA/contents/maps`,
    parser: (data) =>
      (data as GitHubContentItem[]).map((m) => m.name).filter((m) => !tutorialMaps.includes(m)),
  } satisfies GithubAPIType,
  ai: {
    name: 'ai',
    url: `https://${host}/repos/jamiephan/HeroesOfTheStorm_AIMaps/contents/maps`,
    parser: (data) => (data as GitHubContentItem[]).map((m) => m.name),
  } satisfies GithubAPIType,
  trymode20: {
    name: 'trymode20',
    url: `https://${host}/repos/jamiephan/HeroesOfTheStorm_TryMode2.0/releases`,
    parser: (data) => (data as GitHubRelease[])[0].assets.map((m) => m.name),
  } satisfies GithubAPIType,
  mods: {
    name: 'mods',
    url: `https://${host}/repos/jamiephan/HeroesOfTheStorm_S2MA/contents/mods`,
    parser: (data) => (data as GitHubContentItem[]).map((m) => m.name),
  } satisfies GithubAPIType,
} as const;

export type GithubAPIKey = keyof typeof GithubAPITypes;

export default async function GithubAPI(type: GithubAPIType): Promise<string[]> {
  const cached = cacheDatabase.get(type.name);
  if (cached !== undefined) {
    logger.info({ type: type.name, count: cached.length }, 'GitHub API cache hit');
    return cached;
  }

  const startTime = Date.now();
  logger.info({ type: type.name, url: type.url }, 'GitHub API cache miss, fetching from upstream');
  const response = await fetch(type.url);
  if (!response.ok) {
    const errorBody = (await response.text().catch(() => '')).slice(0, 500);
    logger.error(
      {
        type: type.name,
        url: type.url,
        status: response.status,
        statusText: response.statusText,
        body: errorBody,
        durationMs: Date.now() - startTime,
      },
      'GitHub API upstream request failed',
    );
    throw new Error(`GitHub API request for ${type.name} failed with status ${response.status}`);
  }

  const responseJson: unknown = await response.json();
  let parsedData: string[];
  try {
    parsedData = type.parser(responseJson);
  } catch (e: unknown) {
    logger.error(
      { err: e, type: type.name, url: type.url, status: response.status },
      'Failed to parse GitHub API response',
    );
    throw e;
  }

  cacheDatabase.set(type.name, parsedData);
  logger.info(
    {
      type: type.name,
      status: response.status,
      count: parsedData.length,
      durationMs: Date.now() - startTime,
    },
    'Fetched and cached GitHub API data',
  );
  return parsedData;
}
