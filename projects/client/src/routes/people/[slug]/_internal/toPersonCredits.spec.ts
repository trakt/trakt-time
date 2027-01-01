import type { CrewPosition } from '$lib/requests/models/CrewPosition.ts';
import type {
  MediaCredit,
  MediaCredits,
} from '$lib/requests/models/MediaCredits.ts';
import { describe, expect, it } from 'vitest';
import { toPersonCredits } from './toPersonCredits.ts';

const credit = (id: number, type: 'cast' | 'crew' = 'crew') =>
  ({ type, media: { id } }) as unknown as MediaCredit;

const toCredits = (
  entries: Partial<Record<CrewPosition, MediaCredit[]>>,
): MediaCredits =>
  new Map(Object.entries(entries) as [CrewPosition, MediaCredit[]][]);

const listed = (result: ReturnType<typeof toPersonCredits>) => [
  result.position,
  result.credits.map(({ media }) => media.id),
];

describe('toPersonCredits', () => {
  const actingDirector = toCredits({
    acting: [credit(1, 'cast')],
    directing: [credit(2)],
  });

  it('should list acting by default', () => {
    const result = toPersonCredits({
      credits: actingDirector,
      requested: null,
      knownFor: 'directing',
    });

    expect(listed(result)).toEqual(['acting', [1]]);
  });

  it('should list the department the visitor came for', () => {
    const result = toPersonCredits({
      credits: actingDirector,
      requested: 'directing',
      knownFor: 'acting',
    });

    expect(listed(result)).toEqual(['directing', [2]]);
  });

  it('should not leave a director who never acted with an empty page', () => {
    const result = toPersonCredits({
      credits: toCredits({ production: [credit(3)], directing: [credit(2)] }),
      requested: null,
      knownFor: 'directing',
    });

    expect(listed(result)).toEqual(['directing', [2]]);
  });

  it('should list any credit when none matches what they are known for', () => {
    const result = toPersonCredits({
      credits: toCredits({ sound: [credit(4)] }),
      requested: 'directing',
      knownFor: 'nonsense',
    });

    expect(listed(result)).toEqual(['sound', [4]]);
  });

  it('should list a title once when a person held two jobs on it', () => {
    const result = toPersonCredits({
      credits: toCredits({ writing: [credit(5), credit(5)] }),
      requested: 'writing',
      knownFor: null,
    });

    expect(listed(result)).toEqual(['writing', [5]]);
  });

  it('should be empty without credits', () => {
    const result = toPersonCredits({
      credits: undefined,
      requested: null,
      knownFor: null,
    });

    expect(listed(result)).toEqual(['acting', []]);
  });
});
