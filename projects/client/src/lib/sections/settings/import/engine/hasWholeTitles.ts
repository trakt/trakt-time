import type { HistoryAddRequest } from '@trakt/api';

export function hasWholeTitles({ shows, seasons }: HistoryAddRequest): boolean {
  if ((seasons?.length ?? 0) > 0) return true;

  return (shows ?? []).some(
    (show) =>
      !show.seasons?.length ||
      show.seasons.some((season) => !season.episodes?.length),
  );
}
