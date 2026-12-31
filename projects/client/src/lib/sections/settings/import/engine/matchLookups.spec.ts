import { api, rawApiFetch } from '$lib/requests/api.ts';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { matchMovies } from './matchMovies.ts';
import { matchShows } from './matchShows.ts';

vi.mock('$lib/requests/api.ts', () => ({ api: vi.fn(), rawApiFetch: vi.fn() }));

const limited = { status: 429, headers: new Headers({ 'Retry-After': '1' }) };

describe('title lookups under rate limits', () => {
  beforeEach(() => vi.useFakeTimers());

  afterEach(() => {
    vi.useRealTimers();
    vi.resetAllMocks();
  });

  it('asks for a movie match again after a rate limit', async () => {
    const match = { index: 0, status: 'not_found' };
    vi.mocked(rawApiFetch)
      .mockResolvedValueOnce(new Response(null, limited))
      .mockResolvedValueOnce(Response.json({ results: [match] }));

    const result = matchMovies([{ index: 0, title: 'Arrival' }]);
    await vi.runAllTimersAsync();

    await expect(result).resolves.toEqual([match]);
    expect(rawApiFetch).toHaveBeenCalledTimes(2);
  });

  it('searches a show again after a rate limit', async () => {
    const exact = vi
      .fn()
      .mockResolvedValueOnce({ ...limited, body: undefined })
      .mockResolvedValueOnce({
        status: 200,
        body: [{ show: { title: 'Dark', year: 2017, ids: { tvdb: 1 } } }],
      });
    vi.mocked(api).mockReturnValue({
      search: { exact },
    } as unknown as ReturnType<typeof api>);

    const result = matchShows([{ index: 0, title: 'Dark' }]);
    await vi.runAllTimersAsync();

    await expect(result).resolves.toMatchObject([
      { index: 0, candidates: [{ title: 'Dark', tvdb: 1 }] },
    ]);
  });
});
