import ProfilePosterWall from '$lib/sections/profile/_internal/ProfilePosterWall.svelte';
import { MEDIA_POSTER_PLACEHOLDER } from '$lib/utils/assets.ts';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import CrossOriginImage from './components/CrossOriginImage.svelte';
import { BLANK_POSTER } from './posterSource.ts';

const locale = vi.hoisted(() => ({ current: 'en' }));

vi.mock('$lib/features/i18n/index.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('$lib/features/i18n/index.ts')>()),
  getLocale: () => locale.current,
}));

const poster = (id: number, file = 'poster') =>
  `https://media.trakt.tv/movies/${id}/thumb/${file}.webp`;

const manifest = (langs: string[]) =>
  Promise.resolve(Response.json({ poster: { langs } }));

const request = vi.fn<typeof fetch>();

const renderPoster = (id: number, loading: 'lazy' | 'eager' = 'lazy') =>
  render(CrossOriginImage, { src: poster(id), alt: `poster ${id}`, loading });

const srcOf = (id: number) =>
  screen.getByAltText(`poster ${id}`).getAttribute('src');

describe('posterSource', () => {
  beforeEach(() => {
    locale.current = 'fr-fr';
    request.mockReset().mockImplementation(() => manifest(['fr', 'de']));
    vi.stubGlobal('fetch', request);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('should render the main poster in english without any request', () => {
    locale.current = 'en';
    renderPoster(1);

    expect(srcOf(1)).toBe(poster(1));
    expect(request).not.toHaveBeenCalled();
  });

  it('should never show the main poster before the language one', async () => {
    renderPoster(2);
    const image = screen.getByAltText('poster 2');
    const shown = [image.getAttribute('src')];
    new MutationObserver(() => shown.push(image.getAttribute('src'))).observe(
      image,
      { attributeFilter: ['src'] },
    );

    await waitFor(() => expect(srcOf(2)).toBe(poster(2, 'poster-fr')));

    expect(shown).toEqual([BLANK_POSTER, poster(2, 'poster-fr')]);
  });

  it('should render the main poster when the language is not listed', async () => {
    request.mockImplementation(() => manifest(['de']));
    renderPoster(3);

    await waitFor(() => expect(srcOf(3)).toBe(poster(3)));
  });

  it('should ask once for a screen full of one title', async () => {
    Array.from({ length: 40 }, () => renderPoster(4));

    await waitFor(() =>
      screen
        .getAllByAltText('poster 4')
        .forEach((image) =>
          expect(image.getAttribute('src')).toBe(poster(4, 'poster-fr')),
        ),
    );
    expect(request).toHaveBeenCalledOnce();
  });

  it('should show the main poster and ask again after a failed lookup', async () => {
    request.mockRejectedValueOnce(new TypeError('offline'));
    const first = renderPoster(5);

    await waitFor(() => expect(srcOf(5)).toBe(poster(5)));
    first.unmount();
    renderPoster(5);

    await waitFor(() => expect(srcOf(5)).toBe(poster(5, 'poster-fr')));
  });

  it('should remember a title without a manifest', async () => {
    request.mockResolvedValue(new Response('', { status: 404 }));
    const first = renderPoster(6);

    await waitFor(() => expect(srcOf(6)).toBe(poster(6)));
    first.unmount();
    renderPoster(6);

    await waitFor(() => expect(srcOf(6)).toBe(poster(6)));
    expect(request).toHaveBeenCalledOnce();
  });

  it('should give up on a lookup that hangs', async () => {
    vi.useFakeTimers();
    request.mockImplementation(
      (_, init) =>
        new Promise((_, reject) =>
          init?.signal?.addEventListener('abort', () => reject(new Error())),
        ),
    );
    renderPoster(7);

    await vi.advanceTimersByTimeAsync(2999);
    expect(srcOf(7)).toBe(BLANK_POSTER);
    await vi.advanceTimersByTimeAsync(1);

    expect(srcOf(7)).toBe(poster(7));
  });

  it('should fall back to the main poster, then the placeholder', async () => {
    renderPoster(8);
    await waitFor(() => expect(srcOf(8)).toBe(poster(8, 'poster-fr')));
    const image = screen.getByAltText('poster 8');

    await fireEvent.error(image);
    expect(srcOf(8)).toBe(poster(8));

    await fireEvent.error(image);
    expect(srcOf(8)).toBe(MEDIA_POSTER_PLACEHOLDER);
  });

  it('should use the placeholder for a broken english poster', async () => {
    locale.current = 'en';
    renderPoster(9);

    await fireEvent.error(screen.getByAltText('poster 9'));

    expect(srcOf(9)).toBe(MEDIA_POSTER_PLACEHOLDER);
  });

  it('should not fade in until the poster itself has loaded', async () => {
    vi.useFakeTimers();
    request.mockImplementation(() => new Promise(() => {}));
    renderPoster(10);
    const image = screen.getByAltText('poster 10');

    await fireEvent.load(image);
    await vi.advanceTimersByTimeAsync(200);

    expect(image).not.toHaveClass('image-loaded');
  });

  it('should wait for a lazy poster to near the viewport', async () => {
    const observed: {
      rootMargin?: string;
      scrollMargin?: string;
      intersect: () => void;
    }[] = [];
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(
          callback: IntersectionObserverCallback,
          options?: IntersectionObserverInit,
        ) {
          observed.push({
            rootMargin: options?.rootMargin,
            scrollMargin: options?.scrollMargin,
            intersect: () =>
              callback(
                [{ isIntersecting: true } as IntersectionObserverEntry],
                this as unknown as IntersectionObserver,
              ),
          });
        }
        observe() {}
        disconnect() {}
      },
    );
    renderPoster(11);

    expect(request).not.toHaveBeenCalled();
    expect(srcOf(11)).toBe(BLANK_POSTER);
    expect(observed.at(0)?.rootMargin).toBe('1250px');
    expect(observed.at(0)?.scrollMargin).toBe('1250px');
    observed.at(0)?.intersect();

    await waitFor(() => expect(srcOf(11)).toBe(poster(11, 'poster-fr')));
  });

  it('should localize posters drawn with a plain image', async () => {
    const { container } = render(ProfilePosterWall, {
      coverUrl: null,
      posters: [poster(12)],
    });

    await waitFor(() =>
      container
        .querySelectorAll('img')
        .forEach((image) =>
          expect(image.getAttribute('src')).toBe(poster(12, 'poster-fr')),
        ),
    );
    expect(request).toHaveBeenCalledOnce();
  });
});
