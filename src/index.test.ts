import { afterAll, beforeAll, describe, expect, it, vi } from 'vite-plus/test';
import cacheDatabase from './helpers/CacheDatabase.js';
import { rootLogger } from './helpers/Logger.js';
import { buildApp } from './index.js';

describe('Fastify server & built-in JSON Schema validation', () => {
  let app: Awaited<ReturnType<typeof buildApp>>;

  beforeAll(async () => {
    app = await buildApp();
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it('serves /api/templates/xml and /api/default/libs', async () => {
    const tplRes = await app.inject({ method: 'GET', url: '/api/templates/xml' });
    expect(tplRes.statusCode).toBe(200);
    expect(Array.isArray(tplRes.json())).toBe(true);

    const defRes = await app.inject({ method: 'GET', url: '/api/default/libs' });
    expect(defRes.statusCode).toBe(200);
    expect(Array.isArray(defRes.json())).toBe(true);
  });

  it('redirects unknown routes to /', async () => {
    const res = await app.inject({ method: 'GET', url: '/nonexistent-route' });
    expect(res.statusCode).toBe(302);
    expect(res.headers.location).toBe('/');
  });

  it('rejects invalid /api/build payloads via Fastify JSON Schema validation with 406', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/build',
      payload: {
        name: 'invalid-name.txt',
        trymode20: 'not-a-boolean',
      },
    });
    expect(res.statusCode).toBe(406);
    const body = res.json<{ error: boolean; message: string }>();
    expect(body.error).toBe(true);
    expect(body.message.length).toBeGreaterThan(0);
  });

  it('logs unhandled 500 errors when upstream GitHub API fails on /api/list/:type', async () => {
    cacheDatabase.clear();
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response('rate limit exceeded', { status: 403 }));
    const errorSpy = vi.spyOn(rootLogger, 'error');

    try {
      const res = await app.inject({ method: 'GET', url: '/api/list/maps' });
      expect(res.statusCode).toBe(500);
      expect(errorSpy).toHaveBeenCalled();
    } finally {
      fetchSpy.mockRestore();
      errorSpy.mockRestore();
      cacheDatabase.clear();
    }
  });
});
