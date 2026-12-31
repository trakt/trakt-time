import type { MediaComment } from '$lib/requests/models/MediaComment.ts';
import { fireEvent, render } from '@testing-library/svelte';
import { BehaviorSubject } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import CommentCard from './CommentCard.svelte';

const state = vi.hoisted(() => ({ isWatched: false }));

vi.mock('$lib/features/auth/stores/useUser.ts', () => ({
  useUser: () => ({ user: new BehaviorSubject({ username: 'me' }) }),
}));

vi.mock('$lib/features/auth/stores/useAuth.ts', () => ({
  useAuth: () => ({ isAuthorized: new BehaviorSubject(false) }),
}));

vi.mock('$lib/features/reactions/useCommentReaction.ts', () => ({
  useCommentReaction: () => ({
    currentReaction: new BehaviorSubject(null),
    summary: new BehaviorSubject(null),
    isReacting: new BehaviorSubject(false),
    react: vi.fn(),
    remove: vi.fn(),
  }),
}));

vi.mock('$lib/sections/media-actions/mark-as-watched/useIsWatched.ts', () => ({
  useIsWatched: () => ({
    isWatched: new BehaviorSubject(state.isWatched),
  }),
}));

const toComment = (overrides: Partial<MediaComment>): MediaComment => ({
  id: 1,
  key: 'comment-1',
  parentId: 0,
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
  comment: '',
  gif: null,
  isSpoiler: false,
  isReview: false,
  replyCount: 0,
  likeCount: 0,
  user: {
    username: 'someone',
    slug: 'someone',
    name: { full: 'Some One' },
    avatar: { url: '' },
    stats: { rating: null, playCount: 0, completedCount: 0 },
  } as MediaComment['user'],
  ...overrides,
});

const renderCard = (
  overrides: Partial<MediaComment>,
  { isWatched = false } = {},
) => {
  state.isWatched = isWatched;

  const { container } = render(CommentCard, {
    props: {
      comment: toComment(overrides),
      watchProps: {} as never,
    },
  });

  return {
    container,
    body: () => container.querySelector('.comment-text') as HTMLElement,
  };
};

describe('CommentCard', () => {
  it.each([
    '<img src="/a.png">',
    '<a href="/movies/heretic-2024">movie</a>',
    '<div class="trakt-spoiler">block</div>',
    'an <span class="trakt-spoiler">inline</span> tag',
    '[spoiler]<b>hidden</b>[/spoiler]',
  ])('should show the raw html %s as plain text', (comment) => {
    const { body } = renderCard({ comment }, { isWatched: true });

    expect(body().querySelector('img, a, div, b, .trakt-spoiler')).toBeNull();
    expect(body().textContent).toContain('<');
  });

  it.each([
    '[click](javascript:void(0))',
    '[click](data:text/plain,hello)',
    '[click](vbscript:hello)',
  ])('should drop the link and keep the words of %s', (comment) => {
    const { body } = renderCard({ comment });

    expect(body().querySelector('a')).toBeNull();
    expect(body().textContent?.trim()).toBe('click');
  });

  it('should render normal markdown', () => {
    const { body } = renderCard({
      comment: '**bold** *soft* [show](/shows/severance)\n\n- one',
    });

    expect(body().querySelector('strong')).toHaveTextContent('bold');
    expect(body().querySelector('em')).toHaveTextContent('soft');
    expect(body().querySelector('li')).toHaveTextContent('one');
    expect(body().querySelector('a')).toHaveAttribute(
      'href',
      '/shows/severance',
    );
  });

  it('should keep single line breaks', () => {
    const { body } = renderCard({ comment: 'first\nsecond' });

    expect(body().querySelector('br')).not.toBeNull();
  });

  it('should render a gif written in markdown', () => {
    const { body } = renderCard({ comment: '![wave](/wave.gif)' });

    expect(body().querySelector('img')).toHaveAttribute('src', '/wave.gif');
  });

  it('should render the attached gif', () => {
    const { container } = renderCard({ gif: { url: '/attached.gif' } });

    expect(container.querySelector('.comment-gif img')).toHaveAttribute(
      'src',
      '/attached.gif',
    );
  });

  it('should show a comment it cannot format as plain text', () => {
    const comment = `${'>'.repeat(20_000)} deep`;
    const { body } = renderCard({ comment });

    expect(body().querySelector('blockquote')).toBeNull();
    expect(body().textContent?.trim()).toBe(comment);
  });

  it('should reveal an inline spoiler on tap', async () => {
    const { body } = renderCard({ comment: 'a [spoiler]secret[/spoiler] b' });
    const spoiler = body().querySelector('.trakt-spoiler') as HTMLElement;

    expect(spoiler).toHaveTextContent('secret');
    await fireEvent.click(spoiler);

    expect(body().querySelector('.trakt-spoiler')).toBeNull();
    expect(body()).toHaveTextContent('a secret b');
  });

  it('should blur a spoiler comment until it is revealed', async () => {
    const { container, body } = renderCard({
      comment: 'the ending',
      isSpoiler: true,
    });

    expect(body()).toHaveClass('is-blurred');
    await fireEvent.click(
      container.querySelector('.spoiler-cover') as HTMLElement,
    );

    expect(body()).not.toHaveClass('is-blurred');
  });
});
