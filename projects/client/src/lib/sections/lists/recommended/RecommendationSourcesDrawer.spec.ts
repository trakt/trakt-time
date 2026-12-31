import type { RecommendationSource } from '$lib/requests/models/RecommendationSource.ts';
import { render, screen } from '@testing-library/svelte';
import { BehaviorSubject } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import RecommendationSourcesDrawer from './RecommendationSourcesDrawer.svelte';

vi.mock('$lib/features/auth/stores/useAuth.ts', () => ({
  useAuth: () => ({ isAuthorized: new BehaviorSubject(true) }),
}));

vi.mock('$lib/features/auth/stores/useUser.ts', () => ({
  useUser: () => ({ user: new BehaviorSubject({}) }),
}));

vi.mock('$lib/utils/transitions/slideEdge', () => ({
  slideEdge: () => ({}),
}));

const toSource = (mediaType: 'movie' | 'show') =>
  ({
    id: 1,
    type: 'activity',
    stars: null,
    mediaType,
    media: {
      key: `${mediaType}-1`,
      slug: `the-${mediaType}`,
      title: `The ${mediaType}`,
      poster: { url: { thumb: `/${mediaType}.webp` } },
    },
  }) as unknown as RecommendationSource;

describe('RecommendationSourcesDrawer', () => {
  it('should list a movie and a show that share a trakt id', () => {
    vi.stubGlobal('matchMedia', () => ({
      matches: false,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));

    render(RecommendationSourcesDrawer, {
      sources: [toSource('movie'), toSource('show')],
      title: 'Heretic',
      onClose: () => {},
    });

    expect(screen.getByAltText('The movie')).toBeInTheDocument();
    expect(screen.getByAltText('The show')).toBeInTheDocument();
    vi.unstubAllGlobals();
  });
});
