import type { NowPlayingItem } from '$lib/requests/models/NowPlayingItem.ts';
import { InvalidateAction } from '$lib/requests/models/InvalidateAction.ts';
import { time } from '$lib/utils/timing/time.ts';
import { render } from '@testing-library/svelte';
import { BehaviorSubject } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import NavbarToastContent from './NavbarToastContent.svelte';

const invalidate = vi.fn();
const nowWatching = new BehaviorSubject<NowPlayingItem | null>(null);
const nowPlaying = new BehaviorSubject<NowPlayingItem | null>(null);

vi.mock('$lib/stores/useInvalidator.ts', () => ({
  useInvalidator: () => ({ invalidate }),
}));

vi.mock('$lib/sections/toast/_internal/useCurrentUserNowWatching', () => ({
  useCurrentUserNowWatching: () => ({ nowWatching }),
}));

vi.mock('$lib/features/toast/_internal/getToastContext.ts', () => ({
  getToastContext: () => ({
    nowPlaying,
    progress: new BehaviorSubject(0),
    remainingMinutes: new BehaviorSubject(0),
  }),
}));

const checkIn = (endsIn: number) =>
  ({
    type: 'movie',
    action: 'checkin',
    startedAt: new Date(Date.now() - time.hours(2)),
    expiresAt: new Date(Date.now() + endsIn),
    media: {},
  }) as unknown as NowPlayingItem;

describe('NavbarToastContent', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    nowWatching.next(null);
    nowPlaying.next(null);
    invalidate.mockClear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should refresh the history when a check-in runs out', async () => {
    render(NavbarToastContent);
    nowWatching.next(checkIn(time.seconds(5)));

    await vi.advanceTimersByTimeAsync(time.seconds(4));
    expect(invalidate).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(time.seconds(1));

    expect(nowPlaying.value).toBeNull();
    expect(invalidate).toHaveBeenCalledExactlyOnceWith(
      InvalidateAction.MarkAsWatched('movie'),
    );
  });

  it('should refresh the history when a check-in arrives already over', async () => {
    render(NavbarToastContent);

    nowWatching.next(checkIn(-time.seconds(1)));
    await vi.advanceTimersByTimeAsync(0);

    expect(nowPlaying.value).toBeNull();
    expect(invalidate).toHaveBeenCalledExactlyOnceWith(
      InvalidateAction.MarkAsWatched('movie'),
    );
  });

  it('should leave the history alone while nothing plays', () => {
    render(NavbarToastContent);
    nowWatching.next(null);

    expect(invalidate).not.toHaveBeenCalled();
  });
});
