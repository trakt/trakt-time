import { APP_ORIGIN } from './appOrigin.ts';

const TRAKT_HOST = 'trakt.tv';
const WEB_PROTOCOLS = new Set(['http:', 'https:']);

export function isTraktUrl(url: string): boolean {
  const resolved = URL.parse(url, APP_ORIGIN);
  if (!resolved) return false;
  if (!WEB_PROTOCOLS.has(resolved.protocol)) return false;
  if (resolved.username || resolved.password) return false;

  return (
    resolved.hostname === TRAKT_HOST ||
    resolved.hostname.endsWith(`.${TRAKT_HOST}`)
  );
}
