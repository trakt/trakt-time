import { afterAll, describe, expect, it, vi } from 'vitest';
import './urlParse.ts';

const native = vi.hoisted(() => {
  const parse = URL.parse;
  Object.defineProperty(URL, 'parse', {
    value: undefined,
    writable: true,
    configurable: true,
  });
  return parse;
});

describe('URL.parse polyfill', () => {
  afterAll(() => {
    Object.defineProperty(URL, 'parse', {
      value: native,
      writable: true,
      configurable: true,
    });
  });

  it('should install itself when the native method is missing', () => {
    expect(URL.parse).not.toBe(native);
  });

  it('should parse an absolute url', () => {
    expect(URL.parse('https://trakt.tv/shows/dark')?.pathname).toBe(
      '/shows/dark',
    );
  });

  it('should resolve a path against the base', () => {
    expect(URL.parse('/shows/dark', 'https://trakt.tv')?.href).toBe(
      'https://trakt.tv/shows/dark',
    );
  });

  it('should return null for an invalid url', () => {
    expect(URL.parse('not a url')).toBeNull();
  });
});
