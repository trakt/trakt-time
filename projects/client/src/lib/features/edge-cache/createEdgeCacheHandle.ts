import type { Handle } from '@sveltejs/kit/hooks';
import { isEdgeCacheable } from './_internal/isEdgeCacheable.ts';

type EdgeCache = Pick<Cache, 'match' | 'put'>;

type EdgeCacheHandleParams = {
  getCache: () => EdgeCache | Nil;
  waitUntil: (promise: Promise<unknown>) => void;
};

const wantsFreshResponse = (request: Request) =>
  request.headers.get('cache-control')?.includes('no-cache') ?? false;

export function createEdgeCacheHandle({
  getCache,
  waitUntil,
}: EdgeCacheHandleParams): Handle {
  return async ({ event, resolve }) => {
    const { request } = event;
    const cache = getCache();

    if (!cache || event.isSubRequest || request.method !== 'GET') {
      return resolve(event);
    }

    const cached = wantsFreshResponse(request)
      ? undefined
      : await cache.match(request);
    if (cached) return new Response(cached.body, cached);

    const response = await resolve(event);
    if (isEdgeCacheable(request, response)) {
      waitUntil(cache.put(request, response.clone()));
    }

    return response;
  };
}
