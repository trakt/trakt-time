import { describe, expect, it } from 'vitest';
import { toLoginReturnPath } from './toLoginReturnPath.ts';

describe('util: toLoginReturnPath', () => {
  it.each(['/', '/vip', '/movies/watchlist', '/profile/me/lists?tab=liked'])(
    'should keep %s',
    (path) => {
      expect(toLoginReturnPath(path)).toBe(path);
    },
  );

  it('should normalize dot segments', () => {
    expect(toLoginReturnPath('/settings/../vip')).toBe('/vip');
  });

  it.each([
    ['an absolute url', 'https://example.com/vip'],
    ['a protocol-relative url', '//example.com/vip'],
    ['a backslash host', '/\\example.com/vip'],
    ['a tab before the host', '/\t/example.com/vip'],
    ['a dot segment before the host', '/..//example.com/vip'],
    ['a current-dir segment before the host', '/.//example.com/vip'],
    ['an encoded dot segment before the host', '/%2e%2e//example.com'],
    ['a script url', 'javascript:void(0)'],
    ['a relative path', 'vip'],
    ['an empty string', ''],
    ['the sign-in callback', '/callback?code=abc'],
    ['the silent renewal page', '/silent-redirect'],
  ])('should reject %s', (_, value) => {
    expect(toLoginReturnPath(value)).toBeNull();
  });

  it.each([null, undefined, { returnTo: '/vip' }])(
    'should reject %o',
    (value) => {
      expect(toLoginReturnPath(value)).toBeNull();
    },
  );
});
