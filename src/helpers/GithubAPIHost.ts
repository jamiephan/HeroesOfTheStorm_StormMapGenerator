import createLogger from './Logger.js';

const logger = createLogger('GitHub API Host');

const host = ((): string => {
  if (process.env.STORMMAP_GITHUB_TOKEN && process.env.STORMMAP_GITHUB_USERNAME) {
    logger.info('Using GitHub API Key');
    return `${process.env.STORMMAP_GITHUB_USERNAME}:${process.env.STORMMAP_GITHUB_TOKEN}@api.github.com`;
  }
  logger.info('Not Using GitHub API Key');
  return 'api.github.com';
})();

export default host;
