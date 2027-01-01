import { EMPTY_CREW } from '$lib/requests/_internal/mapToMediaCrew.ts';
import type { MediaCrew } from '$lib/requests/models/MediaCrew.ts';
import { render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import CastSection from './CastSection.svelte';

const headshot = { url: { thumb: '/a.webp', medium: '/a.webp' } } as const;

const crew = {
  ...EMPTY_CREW,
  directors: [{ key: 'ron', name: 'Ron', jobs: ['Director'], headshot }],
} as unknown as MediaCrew;

const cast = [{ key: 'ada', name: 'Ada', characterName: 'Hero', headshot }];

const heading = () => screen.queryByRole('heading')?.textContent;

describe('CastSection', () => {
  it('should show the actors when the title has a cast', () => {
    render(CastSection, {
      type: 'movie',
      cast: cast as unknown as MediaCrew['cast'],
      crew,
      isLoading: false,
    });

    expect(heading()).toBe('Cast');
    expect(screen.queryByText('Ron')).toBeNull();
    expect(screen.getByRole('link').getAttribute('href')).toBe('/people/ada');
  });

  it.each([
    ['movie', '/people/ron?movies=directing'],
    ['show', '/people/ron?shows=directing'],
    ['episode', '/people/ron?shows=directing'],
  ] as const)('should show the crew of a %s without actors', (type, href) => {
    render(CastSection, { type, cast: [], crew, isLoading: false });

    expect(heading()).toBe('Crew');
    expect(screen.getByText('Director')).toBeInTheDocument();
    expect(screen.getByRole('link').getAttribute('href')).toBe(href);
  });

  it('should hold the row with a skeleton while loading', () => {
    const { container } = render(CastSection, {
      type: 'movie',
      cast: [],
      isLoading: true,
    });

    expect(heading()).toBe('Cast');
    expect(container.querySelectorAll('.cast-skeleton')).toHaveLength(6);
  });

  it('should show nothing without actors, crew or a message', () => {
    const { container } = render(CastSection, {
      type: 'movie',
      cast: [],
      crew: EMPTY_CREW as MediaCrew,
      isLoading: false,
    });

    expect(container.querySelector('section')?.hidden).toBe(true);
  });
});
