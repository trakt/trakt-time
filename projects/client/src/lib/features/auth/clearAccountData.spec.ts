import { time } from '$lib/utils/timing/time.ts';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { clearAccountData } from './clearAccountData.ts';

const cleanup = vi.hoisted(() => ({
  queries: vi.fn(),
  pages: vi.fn(),
}));

vi.mock('$lib/features/query/clearPersistedQueries.ts', () => ({
  clearPersistedQueries: cleanup.queries,
}));

vi.mock('$worker/clearNavigationCaches.ts', () => ({
  clearNavigationCaches: cleanup.pages,
}));

describe('util: clearAccountData', () => {
  afterEach(() => vi.useRealTimers());

  it('should clear the saved queries and pages', async () => {
    await clearAccountData();

    expect(cleanup.queries).toHaveBeenCalledOnce();
    expect(cleanup.pages).toHaveBeenCalledOnce();
  });

  it('should not hold up sign out when storage hangs', async () => {
    vi.useFakeTimers();
    cleanup.queries.mockReturnValue(new Promise(() => {}));
    const done = vi.fn();

    clearAccountData().then(done);
    await vi.advanceTimersByTimeAsync(time.seconds(3));

    expect(done).toHaveBeenCalledOnce();
  });
});
