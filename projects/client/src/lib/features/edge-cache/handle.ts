import { waitUntil } from 'cloudflare:workers';
import { createEdgeCacheHandle } from './createEdgeCacheHandle.ts';

type WorkerCacheStorage = CacheStorage & { default?: Cache };

export const handle = createEdgeCacheHandle({
  getCache: () =>
    (globalThis.caches as WorkerCacheStorage | undefined)?.default,
  waitUntil,
});
