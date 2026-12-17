import fs from 'node:fs';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vite-plus/test';
import cacheDatabase from './helpers/CacheDatabase.js';
import { rootLogger } from './helpers/Logger.js';
import StormMapGenerator from './helpers/StormMapGenerator.js';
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
    const xmlTemplates = tplRes.json<Array<{ name: string; author: string; content: string }>>();
    expect(Array.isArray(xmlTemplates)).toBe(true);
    expect(xmlTemplates).toHaveLength(6);
    for (const tpl of xmlTemplates) {
      expect(typeof tpl.name).toBe('string');
      expect(typeof tpl.author).toBe('string');
      expect(tpl.author).toBe(tpl.author.toLowerCase());
      expect(tpl.author.length).toBeGreaterThan(0);
      expect(typeof tpl.content).toBe('string');
      expect(tpl.content.length).toBeGreaterThan(0);
    }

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

  it('rejects /api/build map names longer than 255 characters with 406', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/build',
      payload: {
        name: `${'a'.repeat(250)}.stormmap`,
        trymode20: false,
        map: 'testmap.stormmap',
        ai: 'none',
        msg: '',
        mods: [],
        xmlFiles: [],
        libsOptions: [],
        gameString: [],
      },
    });
    expect(res.statusCode).toBe(406);
    const body = res.json<{ error: boolean; message: string }>();
    expect(body.error).toBe(true);
    expect(body.message).toMatch(/name/);
  });

  it('enforces dynamic /api/build validation rules for trymode20, maps, mods, xmlFiles, and libsOptions', async () => {
    cacheDatabase.set('trymode20', ['trymode.stormmap']);
    cacheDatabase.set('maps', ['testmap.stormmap']);
    cacheDatabase.set('ai', ['1v1', '5v5']);
    cacheDatabase.set('mods', ['alteracpass.stormmod']);

    const basePayload = {
      name: 'My Map.stormmap',
      trymode20: false,
      map: 'testmap.stormmap',
      ai: 'none',
      msg: '',
      mods: [] as string[],
      xmlFiles: [] as Array<{ name: string; content: string }>,
      libsOptions: [] as Array<{ name: string; value: boolean | number | string }>,
      gameString: [] as string[],
    };

    try {
      // TryMode 2.0 with AI != 'none'
      const tryModeAiRes = await app.inject({
        method: 'POST',
        url: '/api/build',
        payload: { ...basePayload, trymode20: true, map: 'trymode.stormmap', ai: '1v1' },
      });
      expect(tryModeAiRes.statusCode).toBe(406);
      expect(tryModeAiRes.json<{ message: string }>().message).toContain(
        '"ai" option must set to "none"',
      );

      // Unknown official map
      const badMapRes = await app.inject({
        method: 'POST',
        url: '/api/build',
        payload: { ...basePayload, map: 'nonexistent.stormmap' },
      });
      expect(badMapRes.statusCode).toBe(406);
      expect(badMapRes.json<{ message: string }>().message).toContain('Map name should be one of');

      // Unknown mod
      const badModRes = await app.inject({
        method: 'POST',
        url: '/api/build',
        payload: { ...basePayload, mods: ['unknown.stormmod'] },
      });
      expect(badModRes.statusCode).toBe(406);
      expect(badModRes.json<{ message: string }>().message).toContain('Mods name should be one of');

      // Duplicate XML filenames (case-insensitive)
      const dupXmlRes = await app.inject({
        method: 'POST',
        url: '/api/build',
        payload: {
          ...basePayload,
          xmlFiles: [
            { name: 'Custom.xml', content: '<Catalog />' },
            { name: 'custom.xml', content: '<Catalog />' },
          ],
        },
      });
      expect(dupXmlRes.statusCode).toBe(406);
      expect(dupXmlRes.json<{ message: string }>().message).toContain('duplicate file name');

      // Invalid lib option variable key
      const badLibKeyRes = await app.inject({
        method: 'POST',
        url: '/api/build',
        payload: {
          ...basePayload,
          libsOptions: [{ name: 'libCore_gv_doesNotExist', value: true }],
        },
      });
      expect(badLibKeyRes.statusCode).toBe(406);
      expect(badLibKeyRes.json<{ message: string }>().message).toContain('invalid variable key');

      // Malformed gameString line in legacy array
      const badGameStringLineRes = await app.inject({
        method: 'POST',
        url: '/api/build',
        payload: {
          ...basePayload,
          gameString: ['NotAKeyValueLine'],
        },
      });
      expect(badGameStringLineRes.statusCode).toBe(406);

      // Unsupported locale key in multi-locale gameString object
      const badLocaleRes = await app.inject({
        method: 'POST',
        url: '/api/build',
        payload: {
          ...basePayload,
          gameString: { jajp: ['DocInfo/Name=Test'] },
        },
      });
      expect(badLocaleRes.statusCode).toBe(406);

      // Whitespace-only lines and valid multi-locale gameString pass schema validation
      const whitespaceGameStringRes = await app.inject({
        method: 'POST',
        url: '/api/build',
        payload: {
          ...basePayload,
          map: 'nonexistent.stormmap',
          gameString: {
            enus: ['   ', 'DocInfo/Name=Test'],
            zhcn: ['DocInfo/Name=测试'],
          },
        },
      });
      expect(whitespaceGameStringRes.statusCode).toBe(406);
      // Reaching dynamic map validation proves schema accepted the multi-locale & whitespace gameString
      expect(whitespaceGameStringRes.json<{ message: string }>().message).toContain(
        'Map name should be one of',
      );
    } finally {
      cacheDatabase.clear();
    }
  });

  it('serves /api/default/gamestrings/:locale for supported locales and redirects unknown locales', async () => {
    const enRes = await app.inject({ method: 'GET', url: '/api/default/gamestrings/enus' });
    expect(enRes.statusCode).toBe(200);
    expect(enRes.headers['content-type']).toContain('text/plain');

    const upperRes = await app.inject({ method: 'GET', url: '/api/default/gamestrings/zhCN' });
    expect(upperRes.statusCode).toBe(200);

    const invalidRes = await app.inject({ method: 'GET', url: '/api/default/gamestrings/jajp' });
    expect(invalidRes.statusCode).toBe(302);
    expect(invalidRes.headers.location).toBe('/');
  });

  it('redirects unknown /api/templates and /api/default params to / with 302', async () => {
    const tplRes = await app.inject({ method: 'GET', url: '/api/templates/unknown' });
    expect(tplRes.statusCode).toBe(302);
    expect(tplRes.headers.location).toBe('/');

    const defRes = await app.inject({ method: 'GET', url: '/api/default/unknown' });
    expect(defRes.statusCode).toBe(302);
    expect(defRes.headers.location).toBe('/');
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
      const body = res.json<{ error: boolean; message: string }>();
      expect(body.error).toBe(true);
      expect(body.message).toBe('Internal server error');
      expect(body.message).not.toContain('GitHub');
      expect(body.message).not.toContain('403');
    } finally {
      fetchSpy.mockRestore();
      errorSpy.mockRestore();
      cacheDatabase.clear();
    }
  });

  it('streams /api/build responses with chunked transfer encoding and no Content-Length', async () => {
    const streamApp = await buildApp();
    const workDir = await mkdtemp(path.join(os.tmpdir(), 'stormmap-stream-test-'));
    const outputFile = path.join(workDir, 'output.stormmap');
    const payloadBytes = Buffer.alloc(128 * 1024, 0xab);
    await writeFile(outputFile, payloadBytes);

    let cleanupResolved!: () => void;
    const cleanupDone = new Promise<void>((resolve) => {
      cleanupResolved = resolve;
    });

    cacheDatabase.set('trymode20', ['trymode.stormmap']);
    cacheDatabase.set('maps', ['testmap.stormmap']);
    cacheDatabase.set('ai', []);
    cacheDatabase.set('mods', []);

    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(new Uint8Array([1, 2, 3]), { status: 200 }));
    const generateSpy = vi.spyOn(StormMapGenerator.prototype, 'generate').mockResolvedValueOnce({
      filePath: outputFile,
      sizeBytes: payloadBytes.length,
      cleanup: async () => {
        await rm(workDir, { recursive: true, force: true });
        cleanupResolved();
      },
    });

    try {
      const address = await streamApp.listen({ port: 0, host: '127.0.0.1' });
      const body = JSON.stringify({
        name: 'My Map.stormmap',
        trymode20: false,
        map: 'testmap.stormmap',
        ai: 'none',
        msg: '',
        mods: [],
        xmlFiles: [],
        libsOptions: [],
        gameString: [],
      });

      const response = await new Promise<{
        statusCode: number | undefined;
        headers: http.IncomingHttpHeaders;
        data: Buffer;
      }>((resolve, reject) => {
        const req = http.request(
          `${address}/api/build`,
          {
            method: 'POST',
            headers: {
              'content-type': 'application/json',
              'content-length': Buffer.byteLength(body),
            },
          },
          (res) => {
            const chunks: Buffer[] = [];
            res.on('data', (chunk: Buffer) => chunks.push(chunk));
            res.on('end', () => {
              resolve({
                statusCode: res.statusCode,
                headers: res.headers,
                data: Buffer.concat(chunks),
              });
            });
            res.on('error', reject);
          },
        );
        req.on('error', reject);
        req.write(body);
        req.end();
      });

      expect(response.statusCode).toBe(200);
      expect(response.headers['content-length']).toBeUndefined();
      expect(response.headers['transfer-encoding']).toBe('chunked');
      expect(response.headers['content-type']).toBe('application/octet-stream');
      expect(response.data.equals(payloadBytes)).toBe(true);

      await cleanupDone;
      expect(fs.existsSync(workDir)).toBe(false);
    } finally {
      fetchSpy.mockRestore();
      generateSpy.mockRestore();
      cacheDatabase.clear();
      await rm(workDir, { recursive: true, force: true });
      await streamApp.close();
    }
  });
});
