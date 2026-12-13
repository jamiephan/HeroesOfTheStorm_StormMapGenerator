import { afterAll, beforeAll, describe, expect, it } from 'vite-plus/test';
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

  it('serves /templates/xml and /default/libs', async () => {
    const tplRes = await app.inject({ method: 'GET', url: '/templates/xml' });
    expect(tplRes.statusCode).toBe(200);
    expect(Array.isArray(tplRes.json())).toBe(true);

    const defRes = await app.inject({ method: 'GET', url: '/default/libs' });
    expect(defRes.statusCode).toBe(200);
    expect(Array.isArray(defRes.json())).toBe(true);
  });

  it('redirects unknown routes to /', async () => {
    const res = await app.inject({ method: 'GET', url: '/nonexistent-route' });
    expect(res.statusCode).toBe(302);
    expect(res.headers.location).toBe('/');
  });

  it('rejects invalid /build payloads via Fastify JSON Schema validation with 406', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/build',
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
});
