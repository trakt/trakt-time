import type { CrewPosition } from '$lib/requests/models/CrewPosition.ts';
import type { CrewMember, MediaCrew } from '$lib/requests/models/MediaCrew.ts';
import { toTranslatedJob } from '$lib/utils/formatting/string/toTranslatedJob.ts';

export type CrewCredit = {
  key: string;
  name: string;
  jobs: ReadonlyArray<string>;
  headshotUrl: HttpsUrl;
  position: CrewPosition;
};

const toCredits = (
  members: ReadonlyArray<CrewMember>,
  position: CrewPosition,
): CrewCredit[] =>
  members.map((member) => ({
    key: member.key,
    name: member.name,
    jobs: member.jobs,
    headshotUrl: member.headshot.url.medium,
    position,
  }));

/**
 * One credit per person: creators, directors, writers, then the rest of the
 * directing department. `position` is the first department a person appears
 * in, so their page opens on a list that holds this title.
 */
export function toCrewCredits({
  creators,
  directors,
  writers,
}: MediaCrew): CrewCredit[] {
  const credits = [
    ...toCredits(creators, 'created by'),
    ...toCredits(
      directors.filter((member) => member.jobs.includes('Director')),
      'directing',
    ),
    ...toCredits(writers, 'writing'),
    ...toCredits(directors, 'directing'),
  ].reduce((people, credit) => {
    const known = people.get(credit.key);
    const jobs = [...new Set([...(known?.jobs ?? []), ...credit.jobs])];

    return people.set(credit.key, { ...(known ?? credit), jobs });
  }, new Map<string, CrewCredit>());

  return [...credits.values()].map((credit) => ({
    ...credit,
    jobs: credit.jobs.map(toTranslatedJob),
  }));
}
