import { APP_ORIGIN } from './appOrigin.ts';
import { UrlBuilder } from './UrlBuilder.ts';

const PAGE_HOSTS = new Set([
  'trakt.tv',
  'www.trakt.tv',
  'app.trakt.tv',
  new URL(APP_ORIGIN).hostname,
]);

// trakt.tv serves lists under these, where a title slug would otherwise be.
const LIST_SLUGS = new Set([
  'anticipated',
  'boxoffice',
  'collected',
  'favorited',
  'played',
  'popular',
  'recommended',
  'streaming',
  'trending',
  'upcoming',
  'watched',
  'watchlist',
]);

const EPISODE_PATH = /^\/shows\/([^/]+)\/seasons\/(\d+)\/episodes\/(\d+)\/?$/u;
const PAGE_PATH = /^\/(movies|shows|people|users|profile)\/([^/]+)\/?$/u;

const PAGES: Readonly<Record<string, (slug: string) => string>> = {
  movies: (slug) => UrlBuilder.movie(slug),
  shows: (slug) => UrlBuilder.show(slug),
  people: (slug) => UrlBuilder.people(slug),
  users: (slug) => UrlBuilder.profile.user(slug),
  profile: (slug) => UrlBuilder.profile.user(slug),
};

export function isTraktPageHost(hostname: string): boolean {
  return PAGE_HOSTS.has(hostname);
}

export function toAppPath(pathname: string): string | null {
  const [, show, season, episode] = EPISODE_PATH.exec(pathname) ?? [];
  if (show) {
    return UrlBuilder.episode(show, Number(season), Number(episode));
  }

  const [, kind = '', slug = ''] = PAGE_PATH.exec(pathname) ?? [];
  const isList =
    (kind === 'movies' || kind === 'shows') && LIST_SLUGS.has(slug);
  if (!slug || isList) return null;

  return PAGES[kind]?.(slug) ?? null;
}
