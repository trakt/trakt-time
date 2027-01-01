import type { HistoryAddRequest } from '@trakt/api';

export function countPayloadPlays({
  movies,
  shows,
  seasons,
  episodes,
}: HistoryAddRequest): number {
  const showPlays = (shows ?? []).reduce((total, show) => {
    const listed = (show.seasons ?? []).reduce(
      (sum, season) => sum + (season.episodes?.length ?? 1),
      0,
    );
    return total + Math.max(1, listed);
  }, 0);

  return (
    (movies?.length ?? 0) +
    (seasons?.length ?? 0) +
    (episodes?.length ?? 0) +
    showPlays
  );
}
