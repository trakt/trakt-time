import { time } from '$lib/utils/timing/time.ts';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  navigatingTo: null as URL | null,
  clearNavigationCaches: vi.fn(),
  fetch: vi.fn(),
}));

vi.mock('$app/state', () => ({
  navigating: {
    get to() {
      return state.navigatingTo && { url: state.navigatingTo };
    },
  },
}));

vi.mock('$worker/clearNavigationCaches.ts', () => ({
  clearNavigationCaches: state.clearNavigationCaches,
}));

const CURRENT = 'http://localhost/shows';
const TAPPED = new URL('http://localhost/movies/heretic-2024');
const missing = new TypeError(
  'Failed to fetch dynamically imported module: /_app/immutable/a.js',
);

async function openTab() {
  vi.resetModules();
  const location = { href: CURRENT, assign: vi.fn(), reload: vi.fn() };
  vi.stubGlobal('window', { location, addEventListener: vi.fn() });
  const { handleError } = await import('./hooks.client.ts');

  const fail = ({ url = TAPPED, error = missing as unknown } = {}) =>
    handleError({ kind: 'unknown', error, event: { url } } as never);

  return { fail, location };
}

describe('hooks: client', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    state.navigatingTo = new URL(TAPPED);
    state.clearNavigationCaches.mockReset().mockResolvedValue(undefined);
    state.fetch.mockReset().mockResolvedValue(new Response());
    vi.stubGlobal('fetch', state.fetch);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    sessionStorage.clear();
    vi.useRealTimers();
  });

  it('should open the page that was tapped', async () => {
    const { fail, location } = await openTab();

    const result = fail();
    await vi.advanceTimersByTimeAsync(0);

    expect(result).toBeInstanceOf(Promise);
    expect(state.clearNavigationCaches).toHaveBeenCalledOnce();
    expect(location.assign).toHaveBeenCalledWith(TAPPED.href);
    expect(location.reload).not.toHaveBeenCalled();
  });

  it('should reload when the current page is missing its files', async () => {
    state.navigatingTo = null;
    const { fail, location } = await openTab();

    fail({ url: new URL(CURRENT) });
    await vi.advanceTimersByTimeAsync(0);

    expect(location.reload).toHaveBeenCalledOnce();
  });

  it('should keep the saved pages when the connection is down', async () => {
    state.fetch.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    const { fail, location } = await openTab();

    expect(await fail()).toBeUndefined();
    expect(state.clearNavigationCaches).not.toHaveBeenCalled();
    expect(location.assign).not.toHaveBeenCalled();

    fail();
    await vi.advanceTimersByTimeAsync(0);

    expect(location.assign).toHaveBeenCalledWith(TAPPED.href);
  });

  it('should not move for a page that was only preloaded', async () => {
    state.navigatingTo = null;
    const { fail, location } = await openTab();

    const result = fail();
    await vi.advanceTimersByTimeAsync(0);

    expect(result).toBeUndefined();
    expect(location.assign).not.toHaveBeenCalled();
    expect(location.reload).not.toHaveBeenCalled();
  });

  it('should show the error page instead of reloading in a loop', async () => {
    const first = await openTab();
    first.fail();
    const second = await openTab();

    expect(second.fail()).toBeUndefined();
  });

  it('should recover from a later deploy in the same tab', async () => {
    const first = await openTab();
    first.fail();
    await vi.advanceTimersByTimeAsync(time.minutes(1));
    const second = await openTab();

    second.fail();
    await vi.advanceTimersByTimeAsync(0);

    expect(second.location.assign).toHaveBeenCalledWith(TAPPED.href);
  });

  it('should not reload when the reload cannot be remembered', async () => {
    vi.stubGlobal('sessionStorage', {
      getItem: () => null,
      setItem: () => {},
    });
    const { fail } = await openTab();

    expect(fail()).toBeUndefined();
  });

  it('should leave other errors alone', async () => {
    const { fail } = await openTab();

    expect(fail({ error: new Error('boom') })).toBeUndefined();
  });
});
