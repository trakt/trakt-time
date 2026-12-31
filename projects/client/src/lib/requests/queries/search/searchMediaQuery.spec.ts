import { describe, expect, it, vi } from 'vitest';
import { searchMediaQuery } from './searchMediaQuery.ts';

const movie = (title: string, fields: object) => ({
  type: 'movie',
  score: 1,
  movie: {
    title,
    status: 'released',
    year: 2024,
    genres: ['horror'],
    ids: { trakt: title.length, slug: title.toLowerCase() },
    images: {
      fanart: [],
      poster: [],
      logo: [],
      banner: [],
      thumb: [],
      clearart: [],
    },
    ...fields,
  },
});

vi.mock('./getMedia.ts', () => ({
  getMedia: () =>
    Promise.resolve([
      movie('Complete', {}),
      movie('Undated', { year: null }),
      movie('Unsorted', { genres: [] }),
    ]),
}));

describe('query: searchMedia', () => {
  it('should keep titles without a year or genres', async () => {
    const result = await searchMediaQuery({
      query: 'a',
      limit: 3,
      exact: false,
      config: {} as never,
    }).execute();

    expect(result?.items.map((item) => item.title)).toEqual([
      'Complete',
      'Undated',
      'Unsorted',
    ]);
  });
});
