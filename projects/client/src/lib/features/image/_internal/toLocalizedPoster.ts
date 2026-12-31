const posterPattern =
  /^(https:\/\/media\.trakt\.tv\/(?:movies|shows)\/\d+)\/([a-z]+)\/poster\.webp$/;

export type LocalizedPoster = {
  readonly manifest: string;
  readonly toSrc: (language: string) => string;
};

export function toLocalizedPoster(url: string): LocalizedPoster | null {
  const [, title, size] = url.match(posterPattern) ?? [];
  if (!title || !size) return null;

  return {
    manifest: `${title}/images.json`,
    toSrc: (language) => `${title}/${size}/poster-${language}.webp`,
  };
}
