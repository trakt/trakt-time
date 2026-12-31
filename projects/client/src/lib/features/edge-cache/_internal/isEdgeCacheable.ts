const CACHEABLE_STATUSES = new Set([200, 203, 204, 300, 301]);
const UNCACHEABLE_DIRECTIVES = /private|no-cache|no-store/i;

export function isEdgeCacheable(request: Request, response: Response) {
  if (request.method !== 'GET') return false;
  if (!CACHEABLE_STATUSES.has(response.status)) return false;
  if (response.headers.has('set-cookie')) return false;
  if (response.headers.get('vary')?.includes('*')) return false;

  const cacheControl = response.headers.get('cache-control');
  if (!cacheControl) return false;

  return !UNCACHEABLE_DIRECTIVES.test(cacheControl);
}
