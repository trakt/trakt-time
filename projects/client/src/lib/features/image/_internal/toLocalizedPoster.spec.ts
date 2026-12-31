import { describe, expect, it } from 'vitest';
import { toLocalizedPoster } from './toLocalizedPoster.ts';

describe('toLocalizedPoster', () => {
  it('should point at the manifest and the language file of a movie', () => {
    const poster = toLocalizedPoster(
      'https://media.trakt.tv/movies/1060392/medium/poster.webp',
    );

    expect(poster?.manifest).toBe(
      'https://media.trakt.tv/movies/1060392/images.json',
    );
    expect(poster?.toSrc('de')).toBe(
      'https://media.trakt.tv/movies/1060392/medium/poster-de.webp',
    );
  });

  it('should keep the size of a show thumb', () => {
    const poster = toLocalizedPoster(
      'https://media.trakt.tv/shows/1390/thumb/poster.webp',
    );

    expect(poster?.toSrc('fr')).toBe(
      'https://media.trakt.tv/shows/1390/thumb/poster-fr.webp',
    );
  });

  it.each([
    'https://media.trakt.tv/seasons/1/thumb/poster.webp',
    'https://media.trakt.tv/movies/1/thumb/fanart.webp',
    'https://media.trakt.tv/images/movies/000/000/001/posters/thumb/a.jpg.webp',
    'https://example.com/movies/1/thumb/poster.webp',
    '/placeholders/portrait_placeholder.webp',
  ])('should leave %s alone', (url) => {
    expect(toLocalizedPoster(url)).toBeNull();
  });
});
