export type BuildMapResult = { ok: true; blob: Blob } | { ok: false; message?: string };

/**
 * POSTs a build payload to `/api/build` and never throws: network failures,
 * mid-stream body errors, and non-JSON error bodies (e.g. proxy 502/504 HTML
 * pages) all resolve to `{ ok: false }`.
 */
export async function requestBuildMap(
  payload: unknown,
  fetchFn: typeof fetch = fetch,
): Promise<BuildMapResult> {
  try {
    const response = await fetchFn('/api/build', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (response.ok) {
      const blob = await response.blob();
      return { ok: true, blob };
    }

    let message: string | undefined;
    try {
      const json = (await response.json()) as { message?: unknown } | null;
      if (typeof json?.message === 'string' && json.message.trim().length > 0) {
        message = json.message;
      }
    } catch {
      // Non-JSON error body (e.g. proxy 502/504 HTML page) — fall back to generic error message
    }
    return { ok: false, message };
  } catch {
    return { ok: false };
  }
}
