import crypto from 'node:crypto';
import fs from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import createLogger from './Logger.js';

const logger = createLogger('cache-files');
const basePath = path.resolve('./_cache_files');

interface CacheEntry {
  path: string;
  expire: Date;
}

const fileExpireMap = new Map<string, CacheEntry>();

const getCombinationId = (...args: Array<string | boolean>): string => {
  const hash = crypto.createHash('md5');
  hash.update(args.map((x) => x.toString()).join('-'));
  return hash.digest('hex');
};

const isExpired = (id: string): boolean => {
  const value = fileExpireMap.get(id);
  if (!value) return true;

  if (!fs.existsSync(path.join(basePath, id))) {
    logger.debug(`Cache file ${id} does not exist.`);
    return true;
  }
  return value.expire <= new Date();
};

const getCachePath = async (downloadLink: string, id: string): Promise<string> => {
  if (!isExpired(id)) {
    const existing = fileExpireMap.get(id);
    if (existing) {
      logger.info({ id, downloadLink, path: existing.path }, 'File cache hit');
      return existing.path;
    }
  }

  const startTime = Date.now();
  logger.info({ id, downloadLink }, 'File cache miss or expired, downloading file');

  const fileResponse = await fetch(downloadLink);
  if (!fileResponse.ok) {
    logger.error(
      {
        id,
        downloadLink,
        status: fileResponse.status,
        statusText: fileResponse.statusText,
        durationMs: Date.now() - startTime,
      },
      'Failed to download file from upstream',
    );
    throw new Error(`Failed to download ${downloadLink}: HTTP ${fileResponse.status}`);
  }

  const fileData = await fileResponse.arrayBuffer();

  await mkdir(basePath, { recursive: true });
  const localFilePath = path.join(basePath, id);
  await writeFile(localFilePath, Buffer.from(fileData));

  const expiryDate = new Date();
  const expireSeconds = Number.parseInt(process.env.MAP_FILE_CACHE_EXPIRE ?? '3600', 10);
  expiryDate.setSeconds(expiryDate.getSeconds() + expireSeconds);

  const resolvedPath = path.resolve(localFilePath);
  fileExpireMap.set(id, {
    path: resolvedPath,
    expire: expiryDate,
  });

  logger.info(
    {
      id,
      downloadLink,
      localFilePath: resolvedPath,
      sizeBytes: fileData.byteLength,
      expireAt: expiryDate.toISOString(),
      durationMs: Date.now() - startTime,
    },
    'Downloaded and cached file',
  );

  return resolvedPath;
};

export const getMapLocalPath = async (
  isTryMode: boolean,
  mapName: string,
  aiComp: string,
): Promise<string> => {
  let downloadLink = '';

  if (isTryMode) {
    downloadLink = `https://github.com/jamiephan/HeroesOfTheStorm_TryMode2.0/releases/latest/download/${encodeURIComponent(mapName)}`;
  } else if (aiComp === 'none') {
    downloadLink = `https://github.com/jamiephan/HeroesOfTheStorm_S2MA/raw/main/maps/${encodeURIComponent(mapName)}`;
  } else {
    downloadLink = `https://raw.githubusercontent.com/jamiephan/HeroesOfTheStorm_AIMaps/main/maps/${aiComp}/${encodeURIComponent(mapName)}`;
  }

  const combinationId = getCombinationId(isTryMode, mapName, aiComp);
  return getCachePath(downloadLink, combinationId);
};

export const getModsLocalPath = async (modName: string): Promise<string> => {
  const downloadLink = `https://github.com/jamiephan/HeroesOfTheStorm_S2MA/raw/main/mods/${encodeURIComponent(modName)}`;
  return getCachePath(downloadLink, getCombinationId(modName));
};
