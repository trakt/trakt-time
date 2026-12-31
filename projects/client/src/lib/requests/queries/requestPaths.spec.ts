import { describe, expect, it, vi } from 'vitest';
import { addToListRequest } from './users/addToListRequest.ts';

const requestedUrl = async (
  send: (fetch: typeof globalThis.fetch) => Promise<unknown>,
) => {
  const fetch = vi.fn((_input: RequestInfo | URL) =>
    Promise.resolve(new Response(null, { status: 201 })),
  );
  await send(fetch as unknown as typeof globalThis.fetch);

  return `${fetch.mock.calls.at(0)?.at(0)}`;
};

describe('request paths', () => {
  it.each([
    [undefined, 12, '/users/me/lists/12/items'],
    ['sean', 'my-list', '/users/sean/lists/my-list/items'],
    ['a/b', 'c?d', '/users/a%2Fb/lists/c%3Fd/items'],
  ])('should address the list of %s', async (userId, listId, expected) => {
    const url = await requestedUrl((fetch) =>
      addToListRequest({ fetch, userId, listId, body: {} }),
    );

    expect(url.endsWith(expected)).toBe(true);
  });
});
