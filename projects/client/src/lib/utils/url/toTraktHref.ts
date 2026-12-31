import { APP_ORIGIN } from './appOrigin.ts';
import { isTraktUrl } from './isTraktUrl.ts';

const PROTOCOL_RELATIVE = '//';

const toRelativeHref = ({ pathname, search, hash }: URL) =>
  `${pathname}${search}${hash}`;

export function toTraktHref(href: string): string | null {
  if (!isTraktUrl(href)) return null;
  if (href.startsWith('#') || href.startsWith('?')) return href;

  const resolved = new URL(href, APP_ORIGIN);
  if (href === resolved.origin) return href;
  if (URL.parse(href)) return resolved.href;

  const relative = toRelativeHref(resolved);
  const isSameOrigin = resolved.origin === APP_ORIGIN;
  if (!isSameOrigin || relative.startsWith(PROTOCOL_RELATIVE)) {
    return resolved.href;
  }

  return relative;
}
