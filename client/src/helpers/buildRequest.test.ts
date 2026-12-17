import { describe, expect, it } from 'vite-plus/test';
import { requestBuildMap } from './buildRequest';

const payload = { name: 'My Map.stormmap' };

const fetchReturning =
  (response: Response): typeof fetch =>
  () =>
    Promise.resolve(response);

describe('requestBuildMap', () => {
  it('returns the blob on HTTP 200', async () => {
    const bytes = new Uint8Array([1, 2, 3, 4]);
    let capturedInit: RequestInit | undefined;
    const fetchFn: typeof fetch = (_input, init) => {
      capturedInit = init;
      return Promise.resolve(new Response(bytes, { status: 200 }));
    };

    const result = await requestBuildMap(payload, fetchFn);

    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error('expected ok result');
    expect(new Uint8Array(await result.blob.arrayBuffer())).toEqual(bytes);
    expect(capturedInit?.method).toBe('POST');
    expect(capturedInit?.body).toBe(JSON.stringify(payload));
  });

  it('extracts the server message on HTTP 406 JSON errors', async () => {
    const result = await requestBuildMap(
      payload,
      fetchReturning(
        new Response(JSON.stringify({ error: true, message: 'Map name should be one of: a, b' }), {
          status: 406,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    );

    expect(result).toEqual({ ok: false, message: 'Map name should be one of: a, b' });
  });

  it('falls back to no message on non-JSON HTTP 502 bodies', async () => {
    const result = await requestBuildMap(
      payload,
      fetchReturning(new Response('<html>Bad Gateway</html>', { status: 502 })),
    );

    expect(result).toEqual({ ok: false, message: undefined });
  });

  it('returns a failure result when fetch rejects with a network error', async () => {
    const fetchFn: typeof fetch = () => Promise.reject(new TypeError('Failed to fetch'));

    const result = await requestBuildMap(payload, fetchFn);

    expect(result).toEqual({ ok: false });
    expect(result.ok === false && result.message).toBeUndefined();
  });

  it('returns a failure result when the response body fails mid-stream', async () => {
    const response = new Response(new Uint8Array([1]), { status: 200 });
    response.blob = () => Promise.reject(new TypeError('network error'));

    const result = await requestBuildMap(payload, fetchReturning(response));

    expect(result).toEqual({ ok: false });
    expect(result.ok === false && result.message).toBeUndefined();
  });
});
