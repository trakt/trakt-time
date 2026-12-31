import { APP_ORIGIN } from './appOrigin.ts';
import { isTraktPageHost, toAppPath } from './toAppPath.ts';
import { toTraktHref } from './toTraktHref.ts';

export function toAppHref(href: string): string | null {
  const traktHref = toTraktHref(href);
  if (!traktHref) return null;

  const resolved = new URL(traktHref, APP_ORIGIN);
  if (!isTraktPageHost(resolved.hostname)) return traktHref;

  const path = toAppPath(resolved.pathname);
  if (!path) return traktHref;

  return `${path}${resolved.search}${resolved.hash}`;
}
