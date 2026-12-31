import { describe, expect, it } from 'vitest';
import { toAppHref } from './toAppHref.ts';

describe('util: toAppHref', () => {
  it.each([
    ['https://trakt.tv/movies/heretic-2024', '/movies/heretic-2024'],
    ['https://trakt.tv/movies/heretic-2024/', '/movies/heretic-2024'],
    ['http://www.trakt.tv/shows/taxi', '/shows/taxi'],
    [
      'https://app.trakt.tv/shows/taxi/seasons/1/episodes/2',
      '/shows/taxi/seasons/1/episodes/2',
    ],
    ['https://trakt.tv/people/tom-hanks', '/people/tom-hanks'],
    ['https://trakt.tv/users/sean', '/profile/sean'],
    ['https://trakt.tv/profile/sean', '/profile/sean'],
    ['/users/sean', '/profile/sean'],
    ['/movies/heretic-2024?a=1#cast', '/movies/heretic-2024?a=1#cast'],
  ])('should open %s on its own page', (href, expected) => {
    expect(toAppHref(href)).toBe(expected);
  });

  it.each([
    'https://trakt.tv',
    'https://trakt.tv/vip',
    'https://trakt.tv/movies/trending',
    'https://trakt.tv/shows/taxi/seasons/1',
    'https://trakt.tv/users/sean/watchlist',
    'https://forums.trakt.tv/users/sean',
    '/movies/upcoming',
    '#section',
  ])('should leave %s as it is', (href) => {
    expect(toAppHref(href)).toBe(href);
  });

  it('should drop a link to another site', () => {
    expect(toAppHref('https://example.com/movies/heretic-2024')).toBeNull();
  });
});
