import { getLocale } from '$lib/features/i18n/index.ts';
import { whenInViewport } from '$lib/utils/actions/whenInViewport.ts';
import { MEDIA_POSTER_PLACEHOLDER } from '$lib/utils/assets.ts';
import type { Attachment } from 'svelte/attachments';
import {
  getPosterLanguages,
  hasRequestedPosterLanguages,
} from './_internal/getPosterLanguages.ts';
import { toLocalizedPoster } from './_internal/toLocalizedPoster.ts';
import { toPosterLanguages } from './_internal/toPosterLanguages.ts';

// An empty 2:3 image: it holds the poster's box, and hides the alt text, while
// the language is looked up.
export const BLANK_POSTER =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='450'/%3E";

// How far ahead of the viewport Chrome starts loading a lazy image.
const LOOKUP_DISTANCE = '1250px';

const attachments = new Map<string, Attachment<HTMLImageElement>>();

/** The `src` to render before {@link posterSource} has picked a file. */
export function toInitialPosterSrc<T extends string | Nil>(url: T) {
  if (!url || !toLocalizedPoster(url)) return url;

  return toPosterLanguages(getLocale()).length > 0 ? BLANK_POSTER : url;
}

function attachPoster(url: string): Attachment<HTMLImageElement> {
  return (image) => {
    const poster = toLocalizedPoster(url);
    if (!poster) return;

    let sources: ReadonlyArray<string> = [url, MEDIA_POSTER_PLACEHOLDER];
    let isAttached = true;
    let gate: ReturnType<typeof whenInViewport> | undefined;

    const show = (source: string) => {
      if (image.getAttribute('src') !== source) {
        image.setAttribute('src', source);
      }
    };

    const showFallback = () => {
      const failed = sources.indexOf(image.getAttribute('src') ?? '');
      const fallback = failed < 0 ? undefined : sources.at(failed + 1);
      if (fallback) show(fallback);
    };

    const detach = () => {
      isAttached = false;
      image.removeEventListener('error', showFallback);
      gate?.destroy?.();
    };

    image.addEventListener('error', showFallback);

    const languages = toPosterLanguages(getLocale());
    if (languages.length === 0) return detach;

    const pickLanguage = async () => {
      const available = await getPosterLanguages(poster.manifest);
      if (!isAttached) return;

      const language = languages.find((code) => available.includes(code));
      if (language) sources = [poster.toSrc(language), ...sources];
      show(sources.at(0) ?? url);
    };

    show(BLANK_POSTER);

    const isDeferred =
      image.getAttribute('loading') === 'lazy' &&
      !hasRequestedPosterLanguages(poster.manifest);
    if (isDeferred) {
      gate = whenInViewport(image, {
        callback: pickLanguage,
        rootMargin: LOOKUP_DISTANCE,
        scrollMargin: LOOKUP_DISTANCE,
      });
    } else {
      pickLanguage();
    }

    return detach;
  };
}

/**
 * Shows a movie or show poster in the viewer's language. It falls back to the
 * main poster, then to the placeholder.
 */
export function posterSource(url: string | Nil) {
  if (!url) return undefined;

  const attachment = attachments.get(url) ?? attachPoster(url);
  attachments.set(url, attachment);

  return attachment;
}
