import { mockRequestEvent } from '$test/request/mockRequestEvent.ts';
import { describe, expect, it, vi } from 'vitest';
import { createEdgeCacheHandle } from './createEdgeCacheHandle.ts';

const URL = 'http://localhost/sitemap.xml';

function setup({
  cached,
  cacheControl = 'public, max-age=3600',
  responseInit = {},
  requestInit = {},
}: {
  cached?: Response;
  cacheControl?: string;
  responseInit?: ResponseInit;
  requestInit?: RequestInit;
} = {}) {
  const cache = {
    match: vi.fn(() => Promise.resolve(cached)),
    put: vi.fn(() => Promise.resolve()),
  };
  const resolve = vi.fn(() =>
    Promise.resolve(
      new Response('fresh', {
        ...responseInit,
        headers: { 'cache-control': cacheControl, ...responseInit.headers },
      }),
    ),
  );
  const handle = createEdgeCacheHandle({
    getCache: () => cache,
    waitUntil: vi.fn(),
  });
  const event = mockRequestEvent({
    url: URL,
    request: new Request(URL, requestInit),
  });

  return { cache, resolve, run: () => handle({ event, resolve }) };
}

describe('createEdgeCacheHandle', () => {
  it('should serve a cached response without rendering', async () => {
    const { resolve, run } = setup({ cached: new Response('cached') });

    expect(await (await run()).text()).toBe('cached');
    expect(resolve).not.toHaveBeenCalled();
  });

  it('should store a public response', async () => {
    const { cache, run } = setup();

    expect(await (await run()).text()).toBe('fresh');
    expect(cache.put).toHaveBeenCalledOnce();
  });

  it('should skip the lookup when the client asks for a fresh response', async () => {
    const { cache, run } = setup({
      cached: new Response('cached'),
      requestInit: { headers: { 'cache-control': 'no-cache' } },
    });

    expect(await (await run()).text()).toBe('fresh');
    expect(cache.match).not.toHaveBeenCalled();
  });

  it.each([
    ['a private page', { cacheControl: 'private, no-store' }],
    ['a response without a policy', { cacheControl: '' }],
    ['an error', { responseInit: { status: 500 } }],
    ['a not found page', { responseInit: { status: 404 } }],
    [
      'a response that sets a cookie',
      { responseInit: { headers: { 'set-cookie': 'a=b' } } },
    ],
  ])('should not store %s', async (_, options) => {
    const { cache, run } = setup(options);

    await run();

    expect(cache.put).not.toHaveBeenCalled();
  });

  it('should bypass the cache for other methods', async () => {
    const { cache, run } = setup({ requestInit: { method: 'POST' } });

    await run();

    expect(cache.match).not.toHaveBeenCalled();
    expect(cache.put).not.toHaveBeenCalled();
  });
});
