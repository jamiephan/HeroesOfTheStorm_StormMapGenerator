import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import cacheDatabase from './CacheDatabase.js';
import GithubAPI, { GithubAPITypes } from './GithubAPI.js';

const loggerCalls = vi.hoisted(() => [] as unknown[][]);

vi.mock('./Logger.js', () => {
  const record =
    (level: string) =>
    (...args: unknown[]) => {
      loggerCalls.push([level, ...args]);
    };
  const logger = {
    trace: record('trace'),
    debug: record('debug'),
    info: record('info'),
    warn: record('warn'),
    error: record('error'),
    fatal: record('fatal'),
  };
  return {
    default: () => logger,
    rootLogger: logger,
  };
});

const TEST_TOKEN = 'test-dummy-token';
const TEST_USERNAME = 'test-dummy-user';
const MAPS_URL = 'https://api.github.com/repos/jamiephan/HeroesOfTheStorm_S2MA/contents/maps';

const jsonResponse = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const getHeaders = (init: RequestInit | undefined): Record<string, string> =>
  (init?.headers ?? {}) as Record<string, string>;

describe('GithubAPI', () => {
  const originalToken = process.env.STORMMAP_GITHUB_TOKEN;
  const originalUsername = process.env.STORMMAP_GITHUB_USERNAME;

  const restoreEnv = () => {
    if (originalToken === undefined) delete process.env.STORMMAP_GITHUB_TOKEN;
    else process.env.STORMMAP_GITHUB_TOKEN = originalToken;
    if (originalUsername === undefined) delete process.env.STORMMAP_GITHUB_USERNAME;
    else process.env.STORMMAP_GITHUB_USERNAME = originalUsername;
  };

  beforeEach(() => {
    cacheDatabase.clear();
    loggerCalls.length = 0;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    restoreEnv();
    cacheDatabase.clear();
  });

  it('never embeds credentials in GithubAPITypes URLs', async () => {
    process.env.STORMMAP_GITHUB_TOKEN = TEST_TOKEN;
    process.env.STORMMAP_GITHUB_USERNAME = TEST_USERNAME;
    vi.resetModules();
    const { GithubAPITypes: freshTypes } = await import('./GithubAPI.js');

    for (const types of [GithubAPITypes, freshTypes]) {
      for (const type of Object.values(types)) {
        expect(type.url.startsWith('https://api.github.com/repos/')).toBe(true);
        expect(type.url).not.toContain('@');
        expect(type.url).not.toContain(TEST_TOKEN);
        expect(type.url).not.toContain(TEST_USERNAME);
      }
    }
  });

  it('sends the token via an Authorization Bearer header when configured', async () => {
    process.env.STORMMAP_GITHUB_TOKEN = TEST_TOKEN;
    process.env.STORMMAP_GITHUB_USERNAME = TEST_USERNAME;
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonResponse([{ name: 'a.stormmap' }]));

    const result = await GithubAPI(GithubAPITypes.maps);

    expect(result).toEqual(['a.stormmap']);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe(MAPS_URL);
    const headers = getHeaders(init);
    expect(headers.Authorization).toBe(`Bearer ${TEST_TOKEN}`);
    expect(headers.Accept).toBe('application/vnd.github+json');
    expect(headers['User-Agent']).toBe('HeroesOfTheStorm_StormMapGenerator');
  });

  it('omits the Authorization header when no token is configured', async () => {
    delete process.env.STORMMAP_GITHUB_TOKEN;
    delete process.env.STORMMAP_GITHUB_USERNAME;
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonResponse([{ name: 'a.stormmap' }]));

    await GithubAPI(GithubAPITypes.maps);

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe(MAPS_URL);
    expect(getHeaders(init)).not.toHaveProperty('Authorization');
  });

  it('never logs the token on cache miss or upstream HTTP 403 failure', async () => {
    process.env.STORMMAP_GITHUB_TOKEN = TEST_TOKEN;
    process.env.STORMMAP_GITHUB_USERNAME = TEST_USERNAME;
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response('rate limit exceeded', { status: 403 }),
    );

    await expect(GithubAPI(GithubAPITypes.maps)).rejects.toThrow(/403/);

    const levels = loggerCalls.map((c) => c[0]);
    expect(levels).toContain('info');
    expect(levels).toContain('error');
    const serialized = JSON.stringify(loggerCalls);
    expect(serialized).not.toContain(TEST_TOKEN);
    expect(serialized).not.toContain(`${TEST_USERNAME}:`);
  });

  it('never logs the token on successful fetch', async () => {
    process.env.STORMMAP_GITHUB_TOKEN = TEST_TOKEN;
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(jsonResponse([{ name: 'a.stormmap' }]));

    await GithubAPI(GithubAPITypes.maps);

    expect(loggerCalls.length).toBeGreaterThan(0);
    expect(JSON.stringify(loggerCalls)).not.toContain(TEST_TOKEN);
  });

  it('coalesces concurrent cache misses for the same type into a single fetch', async () => {
    let resolveFetch!: (r: Response) => void;
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve;
        }),
    );

    const pending = Array.from({ length: 4 }, () => GithubAPI(GithubAPITypes.mods));
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    resolveFetch(jsonResponse([{ name: 'a.stormmod' }, { name: 'b.stormmod' }]));
    const results = await Promise.all(pending);

    for (const r of results) expect(r).toEqual(['a.stormmod', 'b.stormmod']);
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    // Once settled, later calls hit the cache rather than the in-flight map.
    await GithubAPI(GithubAPITypes.mods);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('does not keep failed in-flight requests around for later callers', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response('boom', { status: 500 }))
      .mockResolvedValueOnce(jsonResponse([{ name: 'a.stormmod' }]));

    await expect(GithubAPI(GithubAPITypes.mods)).rejects.toThrow(/500/);
    await expect(GithubAPI(GithubAPITypes.mods)).resolves.toEqual(['a.stormmod']);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it('passes an AbortSignal to fetch', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonResponse([{ name: 'a.stormmap' }]));

    await GithubAPI(GithubAPITypes.maps);

    const [, init] = fetchSpy.mock.calls[0];
    expect(init?.signal).toBeInstanceOf(AbortSignal);
    expect(init?.signal?.aborted).toBe(false);
  });

  describe('parsers', () => {
    it('maps: returns names and filters out tutorial maps', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        jsonResponse([
          { name: 'Alterac Pass.stormmap' },
          { name: 'Tutorial.stormmap' },
          { name: 'Cursed Hollow.stormmap' },
        ]),
      );

      await expect(GithubAPI(GithubAPITypes.maps)).resolves.toEqual([
        'Alterac Pass.stormmap',
        'Cursed Hollow.stormmap',
      ]);
    });

    it('ai: returns entry names', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        jsonResponse([{ name: '1v1' }, { name: '5v5' }]),
      );

      await expect(GithubAPI(GithubAPITypes.ai)).resolves.toEqual(['1v1', '5v5']);
    });

    it('trymode20: returns asset names of the latest release', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        jsonResponse([
          { assets: [{ name: 'new-a.stormmap' }, { name: 'new-b.stormmap' }] },
          { assets: [{ name: 'old.stormmap' }] },
        ]),
      );

      await expect(GithubAPI(GithubAPITypes.trymode20)).resolves.toEqual([
        'new-a.stormmap',
        'new-b.stormmap',
      ]);
    });

    it('mods: returns entry names', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(jsonResponse([{ name: 'a.stormmod' }]));

      await expect(GithubAPI(GithubAPITypes.mods)).resolves.toEqual(['a.stormmod']);
    });

    it.each([
      ['maps', { message: 'Not Found' }],
      ['ai', { message: 'Not Found' }],
      ['trymode20', []],
      ['mods', { message: 'Not Found' }],
    ] as const)('%s: throws on a malformed payload and does not cache it', async (key, payload) => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(jsonResponse(payload));

      await expect(GithubAPI(GithubAPITypes[key])).rejects.toThrow();
      expect(cacheDatabase.get(key)).toBeUndefined();
      expect(loggerCalls.some((c) => c[0] === 'error')).toBe(true);
    });
  });
});
