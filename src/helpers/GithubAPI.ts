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
  logger.debug(`Checking Cache: ${type.name}`);
  if (!cacheDatabase.isExpired(type.name)) {
    logger.debug(`Cache Exist: ${type.name}`);
    const cached = cacheDatabase.get<string[]>(type.name);
    if (cached !== null) {
      return cached;
    }
  }

  logger.info(`Cache is expired: ${type.name}`);
  const response = await fetch(type.url);
  const responseJson: unknown = await response.json();
  const parsedData = type.parser(responseJson);
  cacheDatabase.set(type.name, parsedData);
  logger.debug(`Set Cache: ${type.name}`);
  return parsedData;
}
