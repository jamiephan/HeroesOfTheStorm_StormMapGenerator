import crypto from 'node:crypto';
import fs from 'node:fs';
import { mkdir, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import createLogger from './Logger.js';

const logger = createLogger('cache-files');

const DEFAULT_EXPIRE_SECONDS = 3600;
const DEFAULT_DOWNLOAD_TIMEOUT_MS = 60_000;

interface CacheEntry {
  path: string;
  expire: number;
}

export interface FileCacheOptions {
  /** Directory where cached files are stored. Temp files are created here too so `rename()` stays atomic. */
  baseDir: string;
  /** Upstream download timeout in milliseconds. Defaults to `UPSTREAM_DOWNLOAD_TIMEOUT_MS` or 60s. */
  timeoutMs?: number;
  /** Fetch implementation; defaults to the global `fetch` resolved at call time. */
  fetchFn?: typeof fetch;
  /** Clock in epoch milliseconds; injectable for expiry tests. */
  now?: () => number;
}

export interface FileCache {
  getCachePath: (downloadLink: string, id: string) => Promise<string>;
}

const parsePositiveInt = (raw: string | undefined, fallback: number): number => {
  const value = Number.parseInt(raw ?? '', 10);
  return Number.isNaN(value) || value <= 0 ? fallback : value;
};

const getCombinationId = (...args: Array<string | boolean>): string => {
  const hash = crypto.createHash('md5');
  hash.update(args.map((x) => x.toString()).join('-'));
  return hash.digest('hex');
};

export function createFileCache({
  baseDir,
  timeoutMs = parsePositiveInt(
    process.env.UPSTREAM_DOWNLOAD_TIMEOUT_MS,
    DEFAULT_DOWNLOAD_TIMEOUT_MS,
  ),
  fetchFn = (input, init) => fetch(input, init),
  now = Date.now,
}: FileCacheOptions): FileCache {
  const fileExpireMap = new Map<string, CacheEntry>();
  const inFlightDownloads = new Map<string, Promise<string>>();

  const isExpired = (id: string): boolean => {
    const value = fileExpireMap.get(id);
    if (!value) return true;

    if (!fs.existsSync(path.join(baseDir, id))) {
      logger.debug(`Cache file ${id} does not exist.`);
      return true;
    }
    return value.expire <= now();
  };

  const download = async (downloadLink: string, id: string): Promise<string> => {
    const startTime = Date.now();
    logger.info({ id, downloadLink }, 'File cache miss or expired, downloading file');

    const fileResponse = await fetchFn(downloadLink, {
      signal: AbortSignal.timeout(timeoutMs),
    });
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

    await mkdir(baseDir, { recursive: true });
    const localFilePath = path.join(baseDir, id);
    const tempFilePath = path.join(baseDir, `${id}.${crypto.randomUUID()}.tmp`);
    try {
      await writeFile(tempFilePath, Buffer.from(fileData));
      await rename(tempFilePath, localFilePath);
    } catch (e: unknown) {
      await rm(tempFilePath, { force: true }).catch(() => {});
      throw e;
    }

    const expireSeconds = parsePositiveInt(
      process.env.MAP_FILE_CACHE_EXPIRE,
      DEFAULT_EXPIRE_SECONDS,
    );
    const expire = now() + expireSeconds * 1000;

    const resolvedPath = path.resolve(localFilePath);
    fileExpireMap.set(id, { path: resolvedPath, expire });

    logger.info(
      {
        id,
        downloadLink,
        localFilePath: resolvedPath,
        sizeBytes: fileData.byteLength,
        expireAt: new Date(expire).toISOString(),
        durationMs: Date.now() - startTime,
      },
      'Downloaded and cached file',
    );

    return resolvedPath;
  };

  const getCachePath = (downloadLink: string, id: string): Promise<string> => {
    if (!isExpired(id)) {
      const existing = fileExpireMap.get(id);
      if (existing) {
        logger.info({ id, downloadLink, path: existing.path }, 'File cache hit');
        return Promise.resolve(existing.path);
      }
    }

    // Coalesce concurrent misses for the same id into a single download.
    const inFlight = inFlightDownloads.get(id);
    if (inFlight) {
      logger.info({ id, downloadLink }, 'Joining in-flight file download');
      return inFlight;
    }

    const promise = download(downloadLink, id).finally(() => {
      inFlightDownloads.delete(id);
    });
    inFlightDownloads.set(id, promise);
    return promise;
  };

  return { getCachePath };
}

const defaultCache = createFileCache({ baseDir: path.resolve('./_cache_files') });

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
  return defaultCache.getCachePath(downloadLink, combinationId);
};

export const getModsLocalPath = async (modName: string): Promise<string> => {
  const downloadLink = `https://github.com/jamiephan/HeroesOfTheStorm_S2MA/raw/main/mods/${encodeURIComponent(modName)}`;
  return defaultCache.getCachePath(downloadLink, getCombinationId(modName));
};
