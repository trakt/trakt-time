import {
  type CrewPosition,
  crewPositionSchema,
} from '$lib/requests/models/CrewPosition.ts';
import type { MediaCredits } from '$lib/requests/models/MediaCredits.ts';
import { dedupe } from '$lib/utils/array/dedupe.ts';

const FALLBACK_ORDER: ReadonlyArray<CrewPosition> = [
  'created by',
  'directing',
  'writing',
  ...crewPositionSchema.options,
];

type ToPersonCreditsProps = {
  credits: MediaCredits | Nil;
  requested: string | Nil;
  knownFor: string | Nil;
};

const toPosition = (value: string | Nil) =>
  crewPositionSchema.safeParse(value).data;

/**
 * The department a person page lists: the one the visitor came for, then
 * acting, then whatever the person is known for. Never empty while the person
 * has any credit.
 */
export function toPersonCredits({
  credits,
  requested,
  knownFor,
}: ToPersonCreditsProps) {
  const inPosition = (position: CrewPosition) => {
    const entries = credits?.get(position) ?? [];
    if (position !== 'acting') return entries;

    return entries.filter((credit) => credit.type === 'cast');
  };

  const position =
    [
      toPosition(requested),
      'acting' as const,
      toPosition(knownFor),
      ...FALLBACK_ORDER,
    ]
      .filter((candidate) => candidate != null)
      .find((candidate) => inPosition(candidate).length > 0) ?? 'acting';

  return {
    position,
    credits: dedupe((credit) => credit.media.id, inPosition(position)),
  };
}
