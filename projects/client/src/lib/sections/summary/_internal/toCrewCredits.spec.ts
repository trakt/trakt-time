import { EMPTY_CREW } from '$lib/requests/_internal/mapToMediaCrew.ts';
import type { CrewMember } from '$lib/requests/models/MediaCrew.ts';
import { describe, expect, it } from 'vitest';
import { toCrewCredits } from './toCrewCredits.ts';

const headshotUrl = 'https://media.trakt.tv/people/1/medium/headshot.webp';

const member = (key: string, job: string): CrewMember => ({
  key,
  name: key,
  jobs: [job],
  headshot: { url: { thumb: headshotUrl, medium: headshotUrl } },
});

describe('toCrewCredits', () => {
  it('should list creators, directors, writers, then assistants', () => {
    const credits = toCrewCredits({
      ...EMPTY_CREW,
      writers: [member('writer', 'Writer')],
      directors: [
        member('assistant', 'First Assistant Director'),
        member('director', 'Director'),
      ],
      creators: [member('creator', 'Creator')],
    });

    expect(credits.map(({ key, position }) => [key, position])).toEqual([
      ['creator', 'created by'],
      ['director', 'directing'],
      ['writer', 'writing'],
      ['assistant', 'directing'],
    ]);
  });

  it('should list a person once, with every job', () => {
    const credits = toCrewCredits({
      ...EMPTY_CREW,
      creators: [member('taran', 'Creator')],
      directors: [member('taran', 'Director')],
    });

    expect(credits).toEqual([
      {
        key: 'taran',
        name: 'taran',
        jobs: ['Creator', 'Director'],
        headshotUrl,
        position: 'created by',
      },
    ]);
  });
});
