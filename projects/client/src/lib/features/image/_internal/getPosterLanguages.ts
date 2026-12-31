import z from 'zod';

const ImageManifestSchema = z.object({
  poster: z.object({ langs: z.array(z.string()).nullish() }).nullish(),
});

// Ample for a 5 kB file on a slow mobile network, and bounds how long a poster
// box can stay empty before the main poster takes its place.
const TIMEOUT_MS = 3000;

const requests = new Map<string, Promise<ReadonlyArray<string>>>();

async function fetchPosterLanguages(
  manifest: string,
): Promise<ReadonlyArray<string>> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(manifest, { signal: controller.signal });
    if (response.status >= 500) throw new Error('Image manifest unavailable');
    if (!response.ok) return [];

    const body = ImageManifestSchema.safeParse(await response.json());
    return body.data?.poster?.langs ?? [];
  } finally {
    clearTimeout(timeout);
  }
}

export function hasRequestedPosterLanguages(manifest: string) {
  return requests.has(manifest);
}

export function getPosterLanguages(manifest: string) {
  const cached = requests.get(manifest);
  if (cached) return cached;

  const languages = fetchPosterLanguages(manifest).catch(() => {
    requests.delete(manifest);
    return [];
  });
  requests.set(manifest, languages);

  return languages;
}
