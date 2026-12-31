import { render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Callback from './+page.svelte';

const state = vi.hoisted(() => ({
  signinCallback: vi.fn(),
}));

vi.mock('$lib/features/auth/stores/userManager.ts', () => ({
  getUserManager: () => ({ signinCallback: state.signinCallback }),
}));

const signInWith = async (user: unknown) => {
  let finishSignin: (value: unknown) => void = () => {};
  state.signinCallback.mockReturnValue(
    new Promise((resolve) => {
      finishSignin = resolve;
    }),
  );
  render(Callback);

  const replace = vi.fn<(url: URL) => void>();
  vi.stubGlobal('window', {
    location: { origin: 'https://tvtime.trakt.tv', replace },
  });
  finishSignin(user);
  await vi.waitFor(() => expect(replace).toHaveBeenCalled());

  const url = replace.mock.calls.at(0)?.[0] as URL;
  url.searchParams.delete('_cb');
  return url.href;
};

describe('route: callback', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('should return to the page the person was on', async () => {
    await expect(
      signInWith({ state: '/movies/watchlist?sort=added' }),
    ).resolves.toBe('https://tvtime.trakt.tv/movies/watchlist?sort=added');
  });

  it.each([undefined, {}, { state: '//example.com' }])(
    'should go home for %o',
    async (user) => {
      await expect(signInWith(user)).resolves.toBe('https://tvtime.trakt.tv/');
    },
  );
});
