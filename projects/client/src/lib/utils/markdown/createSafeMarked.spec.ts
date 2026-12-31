import { describe, expect, it } from 'vitest';
import { createSafeMarked } from './createSafeMarked.ts';

const toDom = (html: string) => {
  const container = document.createElement('div');
  container.innerHTML = html;
  return container;
};

describe('createSafeMarked', () => {
  it('should escape raw html', () => {
    const html = createSafeMarked().parse('<img src=x onerror=alert(1)>', {
      async: false,
    });

    expect(toDom(html).querySelector('img')).toBeNull();
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
  });

  it('should build no anchor for an unsafe protocol', () => {
    const container = toDom(
      createSafeMarked().parseInline('[click](javascript:alert(1))', {
        async: false,
      }),
    );

    expect(container.querySelector('a')).toBeNull();
    expect(container.textContent).toContain('click');
  });

  it('should render a relative link', () => {
    const container = toDom(
      createSafeMarked().parseInline('[ok](/people/tom-hanks)', {
        async: false,
      }),
    );

    expect(container.querySelector('a')).toHaveAttribute(
      'href',
      '/people/tom-hanks',
    );
  });

  it.each([
    '[verify](https://example.com/login)',
    'verify: https://example.com/login',
    '<https://example.com/verify>',
    '[verify](//example.com)',
    '[verify](https://trakt.tv.example.com)',
    '[verify](https://someone@trakt.tv/login)',
    '[verify](mailto:support@trakt.tv)',
  ])('should keep only the words of %s', (source) => {
    const container = toDom(
      createSafeMarked().parseInline(source, { async: false }),
    );

    expect(container.querySelector('a')).toBeNull();
    expect(container.textContent).toContain('verify');
  });

  it.each([
    ['https://trakt.tv/movies/heretic-2024', '/movies/heretic-2024'],
    ['https://app.trakt.tv/people/tom-hanks', '/people/tom-hanks'],
    ['https://www.trakt.tv/users/sean', '/profile/sean'],
    ['https://tvtime.trakt.tv/shows/taxi', '/shows/taxi'],
    ['https://forums.trakt.tv/c/trakt', 'https://forums.trakt.tv/c/trakt'],
    ['https://trakt.tv/lists/popular', 'https://trakt.tv/lists/popular'],
  ])('should link %s to %s', (source, expected) => {
    const container = toDom(
      createSafeMarked().parseInline(`[ok](${source})`, { async: false }),
    );

    expect(container.querySelector('a')).toHaveAttribute('href', expected);
  });
});
