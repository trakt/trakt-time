import type { HistoryAddRequest } from '@trakt/api';
import { describe, expect, it } from 'vitest';
import { countPayloadPlays } from './countPayloadPlays.ts';

describe('import: countPayloadPlays', () => {
  it('should count listed episodes one by one and a whole show as one or more', () => {
    const payload = {
      movies: [{ ids: { trakt: 1 } }],
      seasons: [{ ids: { trakt: 2 } }],
      episodes: [{ ids: { trakt: 3 } }, { ids: { trakt: 4 } }],
      shows: [
        { ids: { trakt: 5 } },
        {
          ids: { trakt: 6 },
          seasons: [{ number: 1, episodes: [{ number: 1 }, { number: 2 }] }],
        },
      ],
    } as HistoryAddRequest;

    expect(countPayloadPlays(payload)).toBe(7);
  });
});
