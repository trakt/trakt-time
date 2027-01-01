<script lang="ts">
  import SegmentedControl from '$lib/components/segmented-control/SegmentedControl.svelte';
  import CrossOriginImage from '$lib/features/image/components/CrossOriginImage.svelte';
  import * as m from '$lib/paraglide/messages.js';
  import type { CastMember, MediaCrew } from '$lib/requests/models/MediaCrew.ts';
  import { UrlBuilder } from '$lib/utils/url/UrlBuilder.ts';
  import type { CastGroupType } from './CastGroup.ts';
  import { toActiveCastGroupType, toCastGroups } from './toCastGroups.ts';
  import { toCrewCredits } from './toCrewCredits.ts';

  type Props = {
    type: 'movie' | 'show' | 'episode';
    cast: ReadonlyArray<CastMember>;
    crew?: MediaCrew;
    guestStars?: ReadonlyArray<CastMember>;
    isLoading: boolean;
    emptyMessage?: string;
  };

  const { type, cast, crew, guestStars, isLoading, emptyMessage }: Props =
    $props();

  let selected = $state<CastGroupType>('main');

  const groups = $derived(toCastGroups({ cast, guestStars: guestStars ?? [] }));
  const activeType = $derived(toActiveCastGroupType({ groups, selected }));
  const members = $derived(
    groups.find((group) => group.type === activeType)?.members ?? [],
  );

  const labels: Record<CastGroupType, () => string> = {
    main: m.header_main_cast,
    supporting: m.header_supporting_cast,
  };

  const crewCredits = $derived(
    members.length === 0 && crew ? toCrewCredits(crew) : [],
  );
  const title = $derived(
    crewCredits.length > 0 ? m.drawer_meta_info_crew() : m.header_cast(),
  );

  const people = $derived(
    members.length > 0
      ? members.map((member) => ({
          key: member.key,
          href: UrlBuilder.people(member.key),
          name: member.name,
          role: member.characterName,
          headshotUrl: member.headshot.url.medium,
        }))
      : crewCredits.map((credit) => ({
          key: credit.key,
          href: UrlBuilder.people(
            credit.key,
            type === 'movie'
              ? { movies: credit.position }
              : { shows: credit.position },
          ),
          name: credit.name,
          role: credit.jobs.join(', '),
          headshotUrl: credit.headshotUrl,
        })),
  );

  const isHidden = $derived(!isLoading && people.length === 0 && !emptyMessage);

  const options = $derived(
    groups.map((group) => ({
      value: group.type,
      label: labels[group.type](),
    })),
  );
</script>

<section class="media-section" hidden={isHidden}>
  <div class="cast-header" data-reserve={guestStars !== undefined}>
    <h2 class="summary-section-title">{title}</h2>
    {#if options.length > 1}
      <SegmentedControl
        label={m.header_cast()}
        value={activeType}
        {options}
        onChange={(value) => (selected = value)}
      />
    {/if}
  </div>
  {#if isLoading && cast.length === 0}
    <div class="cast-row" aria-hidden="true">
      {#each Array(6) as _, i (`csk-${i}`)}
        <div class="cast-skeleton">
          <div class="cast-skeleton-avatar"></div>
          <div class="cast-skeleton-line cast-skeleton-line--name"></div>
          <div class="cast-skeleton-line cast-skeleton-line--char"></div>
        </div>
      {/each}
    </div>
  {:else if people.length > 0}
    {#key activeType}
      <div class="cast-row" role="list" data-people={members.length > 0 ? "cast" : "crew"}>
        {#each people as person, i (`${person.key}-${i}`)}
          <a href={person.href} class="cast-member">
            <div class="cast-avatar">
              {#if person.headshotUrl}
                <CrossOriginImage src={person.headshotUrl} alt={person.name} />
              {:else}
                <div class="cast-avatar-placeholder">
                  {person.name.charAt(0)}
                </div>
              {/if}
            </div>
            <p class="cast-name">{person.name}</p>
            <p class="cast-character" title={person.role}>{person.role}</p>
          </a>
        {/each}
      </div>
    {/key}
  {:else if emptyMessage}
    <p class="cast-empty">{emptyMessage}</p>
  {/if}
</section>

<style lang="scss">
  @use '$style/scss/mixins/index' as *;

  .media-section {
    display: flex;
    flex-direction: column;
    gap: var(--gap-s);

    &[hidden] {
      display: none;
    }
  }

  .cast-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--gap-s);

    &[data-reserve='true'] {
      min-height: var(--ni-40);
    }
  }

  .cast-row {
    @include scrollable-row(var(--gap-s));
    margin: 0 calc(-1 * var(--gap-m));
    padding: 0 var(--gap-m);
  }

  .cast-member,
  .cast-skeleton {
    flex-shrink: 0;
    width: var(--trakttime-cast-card-width);
    display: flex;
    flex-direction: column;
    gap: var(--ni-2);
  }

  .cast-member {
    text-decoration: none;

    @include for-mouse {
      &:hover .cast-avatar :global(img) {
        transform: scale(1.04);
      }
    }
  }

  .cast-avatar,
  .cast-skeleton-avatar {
    width: 100%;
    aspect-ratio: 3 / 4;
    margin-bottom: var(--gap-xxs);
    border-radius: var(--trakttime-radius-card);
  }

  .cast-avatar {
    position: relative;
    overflow: hidden;
    background: color-mix(in srgb, var(--trakttime-accent) 10%, var(--color-card-background));

    :global(img) {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
      transition: transform var(--transition-increment) ease-out;
    }

    &::after {
      content: '';
      position: absolute;
      inset: 0;
      border-radius: inherit;
      box-shadow: inset 0 0 0 var(--ni-1) color-mix(in srgb, var(--color-text-primary) 8%, transparent);
      pointer-events: none;
    }
  }

  .cast-avatar-placeholder {
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: var(--trakttime-font-heading);
    font-size: 2rem;
    font-weight: 700;
    background: var(--trakttime-gradient);
    background-clip: text;
    color: transparent;
  }

  .cast-name {
    font-size: 0.8125rem;
    line-height: 1.125rem;
    font-weight: 600;
    color: var(--color-text-primary);
    margin: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .cast-character {
    font-size: 0.75rem;
    line-height: 1rem;
    color: var(--color-text-secondary);
    margin: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .cast-row[data-people='crew'] .cast-character {
    display: -webkit-box;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    -webkit-box-orient: vertical;
    white-space: normal;
    overflow-wrap: anywhere;
  }

  .cast-skeleton-avatar {
    @include shimmer-bg;
  }

  .cast-skeleton-line {
    border-radius: var(--border-radius-s);
    @include shimmer-bg;

    &--name {
      width: 80%;
      height: 1.125rem;
      animation-delay: 0.1s;
    }

    &--char {
      width: 60%;
      height: 1rem;
      animation-delay: 0.2s;
    }
  }

  .cast-empty {
    color: var(--color-text-secondary);
    font-size: 0.8125rem;
    margin: 0;
  }
</style>
