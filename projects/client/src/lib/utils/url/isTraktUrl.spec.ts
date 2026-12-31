import { describe, expect, it } from 'vitest';
import { isTraktUrl } from './isTraktUrl.ts';

describe('util: isTraktUrl', () => {
  it.each([
    'https://trakt.tv',
    'https://app.trakt.tv/movies/heretic-2024',
    'http://trakt.tv/users/me',
    '/movies/heretic-2024',
    '#section',
    '?page=2',
  ])('should accept %s', (value) => {
    expect(isTraktUrl(value)).toBe(true);
  });

  it.each([
    'https://example.com/login',
    'https://trakt.tv.example.com',
    'https://nottrakt.tv',
    'https://trakt.tv@example.com',
    'https://someone@trakt.tv',
    '//example.com',
    '/\\example.com',
    'mailto:support@trakt.tv',
    'javascript:void(0)',
  ])('should reject %s', (value) => {
    expect(isTraktUrl(value)).toBe(false);
  });
});
