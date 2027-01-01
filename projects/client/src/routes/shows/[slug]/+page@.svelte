<script lang="ts">
  import {
    posterSource,
    toInitialPosterSrc,
  } from '$lib/features/image/posterSource.ts';
  import { hasEnded } from '$lib/utils/media/hasEnded.ts';
  import SeoHead from '$lib/features/seo/SeoHead.svelte';
  import { toShowSeo } from '$lib/features/seo/media/toShowSeo.ts';
  import type { PageProps } from './$types.ts';
  import { page } from '$app/state';
  import BackBar from '$lib/components/back-bar/BackBar.svelte';
  import PosterSkeleton from '$lib/components/poster-card/PosterSkeleton.svelte';
  import { useQuery } from '$lib/features/query/useQuery.ts';
  import { showSummaryQuery } from '$lib/requests/queries/shows/showSummaryQuery.ts';
  import { showPeopleQuery } from '$lib/requests/queries/shows/showPeopleQuery.ts';
  import { showIntlQuery } from '$lib/requests/queries/shows/showIntlQuery.ts';
  import { showSeasonsQuery } from '$lib/requests/queries/shows/showSeasonsQuery.ts';
  import SeasonRow from './_internal/SeasonRow.svelte';
  import SeasonListSkeleton from './_internal/SeasonListSkeleton.svelte';
  import RenderFor from '$lib/guards/RenderFor.svelte';
  import WatchedByFollowing from '$lib/features/social-activity/WatchedByFollowing.svelte';
  import { useRelatedList } from '$lib/sections/lists/stores/useRelatedList.ts';
  import SentimentSection from '$lib/sections/summary/components/sentiment/SentimentSection.svelte';
  import TriviaSection from '$lib/sections/summary/components/trivia/TriviaSection.svelte';
  import CastSection from '$lib/sections/summary/_internal/CastSection.svelte';
  import WhereToWatchSection from '$lib/sections/summary/components/where-to-watch/WhereToWatchSection.svelte';
  import CommentsSection from '$lib/sections/summary/_internal/CommentsSection.svelte';
  import SummaryAside from '$lib/sections/summary/components/aside/SummaryAside.svelte';
  import { toMediaDetails } from '$lib/sections/summary/components/details/toMediaDetails.ts';
  import MediaActionsRow from '$lib/sections/summary/_internal/MediaActionsRow.svelte';
  import MoreActionsButton from '$lib/sections/summary/_internal/MoreActionsButton.svelte';
  import MediaCoverHero from '$lib/sections/summary/_internal/MediaCoverHero.svelte';
  import MediaGenres from '$lib/sections/summary/_internal/MediaGenres.svelte';
  import MediaRating from '$lib/sections/summary/_internal/MediaRating.svelte';
  import MediaReactionsRow from '$lib/sections/summary/_internal/MediaReactionsRow.svelte';
  import SummarySkeleton from '$lib/sections/summary/_internal/SummarySkeleton.svelte';
  import { UrlBuilder } from '$lib/utils/url/UrlBuilder.ts';
  import PosterCard from '$lib/components/poster-card/PosterCard.svelte';
  import MediaActionsSheet from '$lib/components/media-actions-sheet/MediaActionsSheet.svelte';
  import { hasAired } from '$lib/utils/media/hasAired.ts';
  import { findRegionalIntl } from '$lib/utils/media/findRegionalIntl.ts';
  import { getLanguageAndRegion, getLocale, languageTag } from '$lib/features/i18n/index.ts';
  import * as m from '$lib/paraglide/messages.js';

  const { data }: PageProps = $props();

  const slug = $derived(page.params.slug ?? '');

  let actionsOpen = $state(false);
  let hasOpenedActions = $state(false);
  let isFadedOut = $state(false);
  $effect(() => {
    slug;
    actionsOpen = false;
  });

  function openActions() {
    hasOpenedActions = true;
    actionsOpen = true;
  }

  const query = $derived(useQuery(showSummaryQuery({ slug })));
  const show = $derived($query.data ?? null);
  const seoShow = $derived(show ?? data.crawlerShow);
  const isLoading = $derived($query.isLoading);

  const peopleQuery = $derived(useQuery(showPeopleQuery({ slug, guestStars: true })));
  const cast = $derived($peopleQuery.data?.cast ?? []);
  const guestStars = $derived($peopleQuery.data?.guestStars ?? []);
  const castLoading = $derived($peopleQuery.isLoading);

  const seasonsQuery = $derived(useQuery(showSeasonsQuery({ slug })));
  const seasons = $derived($seasonsQuery.data ?? []);
  const seasonsLoading = $derived($seasonsQuery.isLoading);

  let openSeason = $state<number | null>(null);
  $effect(() => {
    slug;
    openSeason = null;
  });

  function toggleSeason(num: number) {
    openSeason = openSeason === num ? null : num;
  }

  const locale = $derived(languageTag());
  const details = $derived(
    show
      ? toMediaDetails({
        media: show,
        releaseDate: show.airDate,
        network: show.network,
        ending: show.ending,
        locale: getLocale(),
        language: locale,
      })
      : [],
  );
  const region = $derived(getLanguageAndRegion());
  const intlQuery = $derived(
    useQuery(
      showIntlQuery({
        slug,
        language: region.language,
        enabled: locale !== 'en',
      }),
    ),
  );
  const intl = $derived(
    show
      ? (findRegionalIntl({
          type: 'show',
          translations: $intlQuery.data,
          fallback: {
            title: show.title,
            overview: show.overview ?? '',
            tagline: show.tagline ?? '',
          },
        }) as { title: string; overview: string; tagline: string; country: string })
      : null,
  );

  const relatedResult = $derived(useRelatedList({ type: 'show', slug, page: 1, limit: 12 }));
  const relatedList = $derived(relatedResult.list);
  const relatedLoading = $derived(relatedResult.isLoading);

  const showHasAired = $derived(
    show
      ? hasAired({
          type: 'show',
          effectiveReleaseDate: show.effectiveReleaseDate,
        })
      : false,
  );

  const ratingScore = $derived(
    show?.rating && showHasAired ? show.rating : null,
  );

  const episodeCountLabel = $derived(
    show?.episode.count ? `${show.episode.count} episodes` : null,
  );

  const statusLabel = $derived(
    show?.status.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) ?? null,
  );

</script>

<SeoHead
  {...toShowSeo({
    show: seoShow,
    title: intl?.title,
    overview: intl?.overview,
    url: `${page.url.origin}${page.url.pathname}`,
  })}
/>

<div class="summary-page" class:is-faded-out={isFadedOut}>
  <BackBar href="/shows/watchlist" label={m.page_title_shows()} variant="overlay">
    {#snippet action()}
      {#if show}
        <MoreActionsButton title={intl?.title ?? show.title} onclick={openActions} />
      {/if}
    {/snippet}
  </BackBar>

  {#if (isLoading && !show) || (seasonsLoading && seasons.length === 0)}
    <SummarySkeleton variant="show">
      <section class="summary-section" aria-hidden="true">
        <h2 class="summary-section-title">{m.header_seasons()}</h2>
        <SeasonListSkeleton />
      </section>
    </SummarySkeleton>
  {:else if show}
    <MediaCoverHero coverUrl={show.cover.url.medium} tint={show.colors?.[0]} />

    <div class="summary-content summary-split">
      <SummaryAside posterUrl={show.poster.url.medium} {details}>
        <MediaActionsRow
          watchedProps={{
            type: 'show',
            media: {
              id: show.id,
              effectiveReleaseDate: show.effectiveReleaseDate,
              episode: { count: show.episode.count },
            },
          }}
          title={intl?.title ?? show.title}
          watchlist={{ type: 'show', id: show.id }}
        />
      </SummaryAside>

      <div class="summary-main">
        <div class="summary-header">
          <img
            class="summary-header-poster"
            src={toInitialPosterSrc(show.poster.url.medium)}
            {@attach posterSource(show.poster.url.medium)}
            alt=""
            loading="lazy"
          />
          <div class="summary-info">
            <h1 class="summary-title">{intl?.title ?? show.title}</h1>
            <div class="summary-meta">
              {#if show.year}<span>{show.year}</span>{/if}
              {#if show.network}<span>{show.network}</span>{/if}
              {#if show.certification}
                <span class="summary-cert-badge">{show.certification}</span>
              {/if}
            </div>
            {#if statusLabel}
              <span class="status-badge" data-status={show.status}>
                {statusLabel}
              </span>
            {/if}
            {#if ratingScore}
              <MediaRating score={ratingScore} extraLabel={episodeCountLabel} />
            {/if}
            <MediaReactionsRow type="show" {slug} id={show.id} />
          </div>
        </div>

        <MediaGenres genres={show.genres} />

        <RenderFor audience="authenticated">
          <WatchedByFollowing
            target={{ type: 'show', slug }}
            title={intl?.title ?? show.title}
          />
        </RenderFor>

        {#if intl?.tagline ?? show.tagline}
          <p class="summary-tagline">"{intl?.tagline ?? show.tagline}"</p>
        {/if}

        {#if intl?.overview ?? show.overview}
          <p class="summary-overview">{intl?.overview ?? show.overview}</p>
        {/if}

        <WhereToWatchSection type="show" {slug} />

        <div class="summary-insights">
          <RenderFor audience="authenticated">
            <SentimentSection type="show" {slug} />
            <TriviaSection type="show" {slug} />
          </RenderFor>
        </div>

        {#if seasons.length > 0}
          <section class="summary-section">
            <h2 class="summary-section-title">{m.header_seasons()}</h2>
            <ul class="seasons-list">
              {#each seasons as season (season.id)}
                <SeasonRow
                  {slug}
                  {season}
                  {seasons}
                  showId={show.id}
                  showTitle={intl?.title ?? show.title}
                  isOpen={openSeason === season.number}
                  onToggle={() => toggleSeason(season.number)}
                  hasEnded={hasEnded(show.status)}
                />
              {/each}
            </ul>
          </section>
        {/if}

        <CastSection
          type="show"
          {cast}
          crew={$peopleQuery.data}
          {guestStars}
          isLoading={castLoading}
        />

        <section class="summary-section">
          <h2 class="summary-section-title">{m.header_more_like_this()}</h2>
          {#if $relatedLoading && $relatedList.length === 0}
            <div class="poster-row" aria-hidden="true">
              {#each Array(6) as _, i (`sk-${i}`)}
                <PosterSkeleton />
              {/each}
            </div>
          {:else if $relatedList.length > 0}
            <div class="poster-row" role="list">
              {#each $relatedList as item (item.id)}
                <PosterCard
                  type="show"
                  href={UrlBuilder.show(item.slug)}
                  id={item.id}
                  title={item.title}
                  posterUrl={item.poster.url.thumb}
                />
              {/each}
            </div>
          {/if}
        </section>

        <CommentsSection
          type="show"
          {slug}
          episodeCount={show.episode.count}
          mediaId={show.id}
          mediaTitle={intl?.title ?? show.title}
        />
      </div>
    </div>

    {#if hasOpenedActions}
      <MediaActionsSheet
        type="show"
        id={show.id}
        slug={show.slug}
        title={intl?.title ?? show.title}
        isRateable={showHasAired}
        watchedProps={{
          type: 'show',
          media: {
            id: show.id,
            effectiveReleaseDate: show.effectiveReleaseDate,
            episode: { count: show.episode.count },
          },
        }}
        isOpen={actionsOpen}
        onClose={() => (actionsOpen = false)}
        onDropDelight={(isDropped) => (isFadedOut = isDropped)}
      />
    {/if}
  {/if}
</div>

<style lang="scss">
  @use '$style/scss/mixins/index' as *;

  .summary-page {
    :global(.summary-cover-hero),
    .summary-content {
      transition: filter 1600ms ease-in-out;
    }

    &.is-faded-out :global(.summary-cover-hero),
    &.is-faded-out .summary-content {
      filter: grayscale(1);
    }
  }

  .seasons-list {
    list-style: none;
    margin: 0;
    padding: 0;
    border-radius: var(--trakttime-radius-card);
    overflow: hidden;
    background: var(--color-card-background);
  }

  .status-badge {
    display: inline-block;
    font-size: 0.65rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    padding: var(--gap-xxs) var(--gap-s);
    border-radius: var(--trakttime-radius-pill);
    text-transform: uppercase;
    width: fit-content;

    &[data-status='returning series'] {
      background: color-mix(in srgb, var(--green-500) 20%, transparent);
      color: var(--green-500);
    }

    &[data-status='ended'],
    &[data-status='canceled'] {
      background: color-mix(in srgb, var(--red-500) 20%, transparent);
      color: var(--red-500);
    }

    &[data-status='in production'] {
      background: color-mix(in srgb, var(--blue-500) 20%, transparent);
      color: var(--blue-500);
    }

    &:not([data-status='returning series']):not([data-status='ended']):not([data-status='canceled']):not([data-status='in production']) {
      background: color-mix(in srgb, var(--color-text-secondary) 15%, transparent);
      color: var(--color-text-secondary);
    }
  }

  .poster-row {
    @include scrollable-row;
    margin: 0 calc(-1 * var(--trakttime-page-gutter));
    padding: 0 var(--trakttime-page-gutter);
  }

</style>
