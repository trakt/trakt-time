import { describe, expect, it, vi } from 'vitest';
import { rawApiFetch, unauthorizedApi } from './api.ts';

const spyFetch = () => {
  const spy = vi.fn((_input: RequestInfo | URL, _init?: RequestInit) =>
    Promise.resolve(new Response(null, { status: 200 })),
  );

  return { spy, fetch: spy as unknown as typeof globalThis.fetch };
};

describe('rawApiFetch', () => {
  it.each(['/users/../x', '/users/.\t./x', '/users/.\n./x', '/users/.. '])(
    'should reject path %j',
    async (path) => {
      const { spy, fetch } = spyFetch();

      await expect(rawApiFetch({ fetch, path })).rejects.toThrow(
        'Invalid path',
      );
      expect(spy).not.toHaveBeenCalled();
    },
  );

  it('should keep dots in the query', async () => {
    const { spy, fetch } = spyFetch();

    await rawApiFetch({ fetch, path: '/search?q=..' });

    expect(spy).toHaveBeenCalledOnce();
  });
});

describe('unauthorizedApi', () => {
  it('should keep a path value in its own segment', async () => {
    const { spy, fetch } = spyFetch();

    await unauthorizedApi({ fetch })
      .movies.summary({
        params: { id: 'one/two?a' },
      })
      .catch(() => {});

    expect(`${spy.mock.calls.at(0)?.at(0)}`).toContain('/movies/one%2Ftwo%3Fa');
  });
});
