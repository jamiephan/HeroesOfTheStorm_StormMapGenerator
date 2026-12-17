import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { createFileCache } from './GetFileLocalPath.js';

const LINK = 'https://example.invalid/maps/test.stormmap';
const ID = 'test-cache-id';

const bytesResponse = (bytes: number[], status = 200) =>
  new Response(new Uint8Array(bytes), { status });

describe('createFileCache', () => {
  let baseDir: string;
  const originalExpire = process.env.MAP_FILE_CACHE_EXPIRE;

  beforeEach(async () => {
    baseDir = await mkdtemp(path.join(os.tmpdir(), 'stormmap-cache-test-'));
  });

  afterEach(async () => {
    if (originalExpire === undefined) delete process.env.MAP_FILE_CACHE_EXPIRE;
    else process.env.MAP_FILE_CACHE_EXPIRE = originalExpire;
    await rm(baseDir, { recursive: true, force: true });
  });

  const listTempFiles = async () => (await readdir(baseDir)).filter((f) => f.endsWith('.tmp'));

  it('serves cache hits without re-fetching before expiry', async () => {
    const fetchFn = vi.fn<typeof fetch>(() => Promise.resolve(bytesResponse([1, 2, 3])));
    const cache = createFileCache({ baseDir, fetchFn });

    const first = await cache.getCachePath(LINK, ID);
    const second = await cache.getCachePath(LINK, ID);

    expect(second).toBe(first);
    expect(first).toBe(path.resolve(baseDir, ID));
    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect([...(await readFile(first))]).toEqual([1, 2, 3]);
  });

  it('coalesces concurrent misses into a single download with no leftover temp files', async () => {
    let resolveFetch!: (r: Response) => void;
    const fetchFn = vi.fn<typeof fetch>(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve;
        }),
    );
    const cache = createFileCache({ baseDir, fetchFn });

    const pending = Array.from({ length: 5 }, () => cache.getCachePath(LINK, ID));
    expect(fetchFn).toHaveBeenCalledTimes(1);
    resolveFetch(bytesResponse([9, 8, 7, 6]));
    const results = await Promise.all(pending);

    expect(new Set(results).size).toBe(1);
    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect([...(await readFile(results[0]))]).toEqual([9, 8, 7, 6]);
    expect(await listTempFiles()).toEqual([]);
  });

  it('leaves no partial files after an HTTP failure and retries on the next call', async () => {
    const fetchFn = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response('boom', { status: 500 }))
      .mockResolvedValueOnce(bytesResponse([4, 5]));
    const cache = createFileCache({ baseDir, fetchFn });

    await expect(cache.getCachePath(LINK, ID)).rejects.toThrow(/HTTP 500/);
    expect(await readdir(baseDir)).toEqual([]);

    const result = await cache.getCachePath(LINK, ID);
    expect(fetchFn).toHaveBeenCalledTimes(2);
    expect([...(await readFile(result))]).toEqual([4, 5]);
    expect(await listTempFiles()).toEqual([]);
  });

  it('leaves no partial files after a network error and retries on the next call', async () => {
    const fetchFn = vi
      .fn<typeof fetch>()
      .mockRejectedValueOnce(new TypeError('fetch failed'))
      .mockResolvedValueOnce(bytesResponse([6]));
    const cache = createFileCache({ baseDir, fetchFn });

    await expect(cache.getCachePath(LINK, ID)).rejects.toThrow(/fetch failed/);
    expect(await readdir(baseDir)).toEqual([]);

    const result = await cache.getCachePath(LINK, ID);
    expect(fetchFn).toHaveBeenCalledTimes(2);
    expect([...(await readFile(result))]).toEqual([6]);
  });

  it('re-fetches and atomically replaces the file once the entry expires', async () => {
    process.env.MAP_FILE_CACHE_EXPIRE = '10';
    let nowMs = 1_000_000;
    const fetchFn = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(bytesResponse([1, 1]))
      .mockResolvedValueOnce(bytesResponse([2, 2, 2]));
    const cache = createFileCache({ baseDir, fetchFn, now: () => nowMs });

    const first = await cache.getCachePath(LINK, ID);
    nowMs += 9_000;
    await cache.getCachePath(LINK, ID);
    expect(fetchFn).toHaveBeenCalledTimes(1);

    nowMs += 1_000;
    const second = await cache.getCachePath(LINK, ID);

    expect(fetchFn).toHaveBeenCalledTimes(2);
    expect(second).toBe(first);
    expect([...(await readFile(second))]).toEqual([2, 2, 2]);
    expect(await readdir(baseDir)).toEqual([ID]);
  });

  it('falls back to the default expiry when MAP_FILE_CACHE_EXPIRE is invalid', async () => {
    process.env.MAP_FILE_CACHE_EXPIRE = 'not-a-number';
    let nowMs = 0;
    const fetchFn = vi.fn<typeof fetch>(() => Promise.resolve(bytesResponse([1])));
    const cache = createFileCache({ baseDir, fetchFn, now: () => nowMs });

    await cache.getCachePath(LINK, ID);
    nowMs += 3_599_000;
    await cache.getCachePath(LINK, ID);
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it('passes an AbortSignal with the configured timeout to fetch', async () => {
    const fetchFn = vi.fn<typeof fetch>(() => Promise.resolve(bytesResponse([1])));
    const cache = createFileCache({ baseDir, fetchFn, timeoutMs: 1234 });

    await cache.getCachePath(LINK, ID);

    const [url, init] = fetchFn.mock.calls[0];
    expect(url).toBe(LINK);
    expect(init?.signal).toBeInstanceOf(AbortSignal);
    expect(init?.signal?.aborted).toBe(false);
  });

  it('aborts a stalled download once the timeout elapses', async () => {
    const fetchFn: typeof fetch = (_input, init) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(init.signal?.reason));
      });
    const cache = createFileCache({ baseDir, fetchFn, timeoutMs: 20 });

    await expect(cache.getCachePath(LINK, ID)).rejects.toThrow();
    expect(await readdir(baseDir)).toEqual([]);
  });
});
