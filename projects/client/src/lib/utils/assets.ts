import { asset } from '$app/paths';

export const EPISODE_COVER_PLACEHOLDER = asset(
  'placeholders/landscape_placeholder.webp',
) as HttpsUrl;

export const MEDIA_COVER_LARGE_PLACEHOLDER = asset(
  'placeholders/purple_placeholder.webp',
) as HttpsUrl;

export const MEDIA_COVER_THUMB_PLACEHOLDER = asset(
  'placeholders/landscape_placeholder.webp',
) as HttpsUrl;

export const MEDIA_POSTER_PLACEHOLDER = asset(
  'placeholders/portrait_placeholder.webp',
) as HttpsUrl;

export const PLACEHOLDERS: string[] = [
  EPISODE_COVER_PLACEHOLDER,
  MEDIA_COVER_LARGE_PLACEHOLDER,
  MEDIA_COVER_THUMB_PLACEHOLDER,
  MEDIA_POSTER_PLACEHOLDER,
];
