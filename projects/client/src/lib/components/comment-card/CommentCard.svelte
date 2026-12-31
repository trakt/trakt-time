<script lang="ts">
  import * as m from '$lib/paraglide/messages.js';
  import { useUser } from '$lib/features/auth/stores/useUser.ts';
  import ChatBubbleIcon from '$lib/components/icons/ChatBubbleIcon.svelte';
  import UserAvatar from '$lib/components/avatar/UserAvatar.svelte';
  import CommentReactions from '$lib/features/reactions/CommentReactions.svelte';
  import { UrlBuilder } from '$lib/utils/url/UrlBuilder.ts';
  import { spoilerExtension } from '$lib/sections/summary/components/comments/_internal/marked/spoilerExtension.ts';
  import type { MediaComment } from '$lib/requests/models/MediaComment.ts';
  import StarIcon from '$lib/components/icons/StarIcon.svelte';
  import { languageTag } from '$lib/features/i18n/index.ts';
  import type { ExtendedMediaStoreProps } from '$lib/models/MediaStoreProps.ts';
  import { useIsWatched } from '$lib/sections/media-actions/mark-as-watched/useIsWatched.ts';
  import { toCompactAge } from '$lib/utils/date/toCompactAge.ts';
  import { createSafeMarked } from '$lib/utils/markdown/createSafeMarked.ts';
  import { renderMarkdown } from '$lib/utils/markdown/renderMarkdown.ts';
  import { formatStars, toStarsFromUserRating } from '$lib/utils/rating/toStars.ts';
  import CommentGif from './_internal/CommentGif.svelte';
  import { revealSpoilers } from './_internal/revealSpoilers.ts';
  import { toSpoilerVisibility } from './_internal/toSpoilerVisibility.ts';

  type Props = {
    comment: MediaComment;
    watchProps: ExtendedMediaStoreProps;
    onOpenThread?: (comment: MediaComment) => void;
    onDelete?: (comment: MediaComment) => void;
  };

  const { comment, watchProps, onOpenThread, onDelete }: Props = $props();

  const { user } = useUser();
  const isOwn = $derived(
    !!$user.username && $user.username === comment.user.username,
  );

  let spoilerRevealed = $state(false);
  let expanded = $state(false);
  let commentEl: HTMLElement | undefined = $state(undefined);
  let isOverflowing = $state(false);

  const { isWatched } = $derived(useIsWatched(watchProps));
  const visibility = $derived(
    toSpoilerVisibility({
      isSpoiler: comment.isSpoiler,
      isWatched: $isWatched,
      isRevealed: spoilerRevealed,
    }),
  );

  const marked = $derived(
    createSafeMarked({
      extensions: [spoilerExtension(visibility.showInlineSpoilers)],
    }),
  );

  const displayName = $derived(comment.user.name.full || comment.user.username);

  const age = $derived(
    toCompactAge({ date: comment.createdAt, now: new Date(), locale: languageTag() }),
  );
  const userRating = $derived(comment.user.stats.rating);
  const userStars = $derived(
    userRating
      ? formatStars({ value: toStarsFromUserRating(userRating), locale: languageTag() })
      : null,
  );
  const hasText = $derived(comment.comment.trim().length > 0);

  const html = $derived(
    renderMarkdown(
      () =>
        marked.parse(comment.comment, { gfm: true, breaks: true, async: false }),
      comment.comment,
    ),
  );

  $effect(() => {
    if (commentEl && !expanded) {
      isOverflowing = commentEl.scrollHeight > commentEl.clientHeight;
    }
  });
</script>

<article class="comment-card">
  <header class="comment-header">
    <a
      class="comment-author-link"
      href={UrlBuilder.profile.user(comment.user.slug ?? comment.user.username)}
    >
      <UserAvatar name={displayName} src={comment.user.avatar.url} size="xs" />
      <span class="comment-author">{displayName}</span>
    </a>
    {#if userStars}
      <span class="comment-rating" aria-label={m.text_star_rating_label({ rating: userStars })}>
        <StarIcon fill="full" />
        {userStars}
      </span>
    {/if}
    <span class="comment-time">· {age}</span>
    {#if comment.isReview}
      <span class="review-badge">{m.tag_text_review()}</span>
    {/if}
  </header>

  {#if hasText}
    <div class="comment-body">
      <div
        class="comment-text"
        class:clamped={!expanded}
        class:is-blurred={visibility.isBlurred}
        aria-hidden={visibility.isBlurred || undefined}
        bind:this={commentEl}
        use:revealSpoilers
      >
        {@html html}
      </div>
      {#if visibility.isBlurred}
        <button
          type="button"
          class="spoiler-cover"
          onclick={() => (spoilerRevealed = true)}
        >
          <span class="spoiler-label">{m.text_reveal_spoiler()}</span>
        </button>
      {/if}
    </div>
    {#if !expanded && isOverflowing}
      <button
        class="expand-btn"
        class:is-hidden={visibility.isBlurred}
        onclick={() => (expanded = true)}
      >
        more
      </button>
    {/if}
  {/if}

  {#if comment.gif}
    <CommentGif
      gif={comment.gif}
      isHidden={visibility.isBlurred}
      hasRevealLabel={!hasText}
      onReveal={() => (spoilerRevealed = true)}
    />
  {/if}

  <footer class="comment-footer">
    {#if onOpenThread}
      <button
        type="button"
        class="comment-action comment-action--button"
        onclick={() => onOpenThread?.(comment)}
        aria-label={m.button_label_open_thread({ name: displayName })}
      >
        <ChatBubbleIcon />
        {comment.replyCount > 0 ? comment.replyCount : m.button_text_post_reply()}
      </button>
    {:else}
      <span class="comment-action">
        <ChatBubbleIcon />
        {comment.replyCount}
      </span>
    {/if}
    <CommentReactions id={comment.id} />
    {#if isOwn && onDelete}
      <button
        type="button"
        class="delete-btn"
        onclick={() => onDelete?.(comment)}
        aria-label={m.button_text_delete_comment()}
      >
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z" />
        </svg>
        <span>{m.button_text_delete()}</span>
      </button>
    {/if}
  </footer>
</article>

<style lang="scss">
  @use "$style/scss/mixins/index" as *;

  .comment-card {
    display: flex;
    flex-direction: column;
    gap: var(--gap-s);
    padding: var(--gap-m) 0;
    border-bottom: var(--ni-1) solid var(--color-border);
  }

  .comment-header {
    display: flex;
    align-items: center;
    gap: var(--gap-xs);
    min-width: 0;
  }

  .comment-author-link {
    display: inline-flex;
    align-items: center;
    gap: var(--gap-xs);
    min-width: 0;
    text-decoration: none;

    &:focus-visible {
      outline: var(--ni-2) solid var(--trakttime-accent);
      outline-offset: var(--ni-2);
      border-radius: var(--border-radius-s);
    }

    @media (hover: hover) {
      &:hover .comment-author {
        color: var(--color-text-emphasis);
      }
    }
  }

  .comment-author {
    min-width: 0;
    font-size: 0.9375rem;
    font-weight: 600;
    color: var(--color-text-primary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .comment-rating {
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    gap: var(--ni-2);
    padding: 0 var(--gap-xs);
    border-radius: var(--trakttime-radius-pill);
    background: color-mix(in srgb, var(--trakttime-accent) 16%, transparent);
    color: var(--trakttime-accent);
    font-size: 0.75rem;
    font-weight: 700;
    line-height: 1.25rem;

    :global(svg) {
      width: var(--ni-12);
      height: var(--ni-12);
    }
  }

  .comment-time {
    flex-shrink: 0;
    font-size: 0.875rem;
    color: var(--color-text-secondary);
  }

  .review-badge {
    flex-shrink: 0;
    margin-inline-start: auto;
    padding: 0 var(--gap-xs);
    border: var(--ni-1) solid var(--color-border);
    border-radius: var(--trakttime-radius-pill);
    font-size: 0.6875rem;
    font-weight: 600;
    line-height: 1.25rem;
    color: var(--color-text-secondary);
  }

  .comment-text {
    font-size: 1rem;
    line-height: 1.5;
    color: var(--color-text-primary);
    word-break: break-word;

    transition:
      filter var(--transition-increment) ease-in-out,
      opacity var(--transition-increment) ease-in-out;

    &.is-blurred {
      filter: blur(7px);
      opacity: 0.6;
      pointer-events: none;
      user-select: none;
    }

    &.clamped {
      display: -webkit-box;
      -webkit-line-clamp: 4;
      line-clamp: 4;
      -webkit-box-orient: vertical;
      overflow: hidden;

      :global(*) {
        margin-block: 0;
      }
    }

    :global(p) {
      margin: 0;

      & + :global(p) {
        margin-top: 0.4em;
      }
    }

    :global(img) {
      display: block;
      width: 100%;
      max-height: var(--ni-320);
      margin-top: var(--gap-s);
      object-fit: cover;
      border-radius: var(--trakttime-radius-card);
    }

    :global(a) {
      color: var(--trakttime-accent);
      text-decoration: underline;
    }

    :global(strong) {
      font-weight: 700;
    }

    :global(em) {
      font-style: italic;
    }

    :global(span) {
      transition: filter var(--transition-increment) ease-in-out;
    }

    :global(span.trakt-spoiler) {
      @include spoiler-blur();

      cursor: pointer;
    }

    :global(span.trakt-spoiler *) {
      pointer-events: none;
    }
  }

  .expand-btn {
    align-self: flex-start;
    padding: 0;
    border: none;
    background: none;
    font: inherit;
    font-size: 0.875rem;
    font-weight: 600;
    color: var(--trakttime-accent);
    cursor: pointer;

    &.is-hidden {
      visibility: hidden;
    }
  }

  .comment-body {
    position: relative;
  }

  .spoiler-cover {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    border: none;
    background: none;
    font: inherit;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }

  .spoiler-label {
    padding: 0 var(--gap-s);
    line-height: 1.25rem;
    border-radius: var(--trakttime-radius-pill);
    background: var(--color-floating-background);
    font-size: 0.875rem;
    font-weight: 600;
    color: var(--color-text-primary);
  }

  .comment-footer {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    min-height: var(--ni-32);
    gap: var(--gap-xs) var(--gap-m);
  }

  .comment-action {
    display: inline-flex;
    align-items: center;
    gap: var(--gap-xxs);
    padding: 0;
    border: none;
    background: none;
    font: inherit;
    font-size: 0.875rem;
    color: var(--color-text-secondary);

    :global(svg) {
      width: var(--ni-18);
      height: var(--ni-18);
    }
  }

  .comment-action--button {
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;

    &:hover,
    &:focus-visible {
      color: var(--trakttime-accent);
    }
  }

  .delete-btn {
    margin-inline-start: auto;
    display: inline-flex;
    align-items: center;
    gap: var(--gap-xxs);
    padding: var(--ni-2) var(--gap-s);
    border: var(--ni-1) solid var(--color-border);
    border-radius: var(--trakttime-radius-pill);
    background: none;
    color: var(--color-text-secondary);
    font: inherit;
    font-size: 0.75rem;
    cursor: pointer;

    svg {
      width: var(--ni-12);
      height: var(--ni-12);
    }

    &:hover,
    &:active {
      color: var(--red-500);
      border-color: color-mix(in srgb, var(--red-500) 60%, transparent);
    }
  }
</style>
