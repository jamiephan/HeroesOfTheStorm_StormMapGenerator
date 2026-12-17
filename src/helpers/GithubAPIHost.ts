import createLogger from './Logger.js';

const logger = createLogger('GitHub API Host');

const host = 'api.github.com';

if (process.env.STORMMAP_GITHUB_TOKEN) {
  logger.info('Using GitHub API Key');
} else {
  logger.info('Not Using GitHub API Key');
}

/**
 * Builds request headers for GitHub REST API calls. The token is read at call
 * time and sent only via the `Authorization` header — never embedded in URLs.
 */
export function getGithubApiHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'HeroesOfTheStorm_StormMapGenerator',
  };
  const token = process.env.STORMMAP_GITHUB_TOKEN;
  if (typeof token === 'string' && token.length > 0) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export default host;
