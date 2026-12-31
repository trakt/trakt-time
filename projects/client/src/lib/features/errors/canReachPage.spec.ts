import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { canReachPage } from './canReachPage.ts';

const request = { url: 'https://example.com/discover', timeoutMs: 5000 };

describe('util: canReachPage', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([
    [200, true],
    [404, true],
    [503, false],
  ])('should read a %i answer as %s', async (status, expected) => {
    const fetch = () => Promise.resolve(new Response(null, { status }));

    expect(await canReachPage({ ...request, fetch })).toBe(expected);
  });

  it('should not reach a page when the request fails', async () => {
    const fetch = () => Promise.reject(new TypeError('Failed to fetch'));

    expect(await canReachPage({ ...request, fetch })).toBe(false);
  });

  it('should give up on a connection that never answers', async () => {
    const fetch = () => new Promise<Response>(() => {});

    const isReachable = canReachPage({ ...request, fetch });
    await vi.advanceTimersByTimeAsync(request.timeoutMs);

    expect(await isReachable).toBe(false);
  });
});
