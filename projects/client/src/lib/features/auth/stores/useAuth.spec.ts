import { BehaviorSubject } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { useAuth } from './useAuth.ts';

const state = vi.hoisted(() => ({
  clearAccountData: vi.fn(),
  signoutRedirect: vi.fn(),
  signinRedirect: vi.fn(),
}));

vi.mock('./getAuthContext.ts', () => ({
  getAuthContext: () => ({ isAuthorized: new BehaviorSubject(true) }),
}));

vi.mock('$lib/stores/useInvalidator.ts', () => ({
  useInvalidator: () => ({ invalidate: vi.fn() }),
}));

vi.mock('./userManager.ts', () => ({
  getUserManager: () => ({
    revokeTokens: () => Promise.resolve(),
    signoutRedirect: state.signoutRedirect,
    signinRedirect: state.signinRedirect,
  }),
}));

vi.mock('../clearAccountData.ts', () => ({
  clearAccountData: state.clearAccountData,
}));

describe('store: useAuth', () => {
  it('should clear saved data before leaving for the provider', async () => {
    state.signoutRedirect.mockResolvedValue(undefined);

    await useAuth().logout();

    expect(state.clearAccountData).toHaveBeenCalledOnce();
    expect(state.signoutRedirect).toHaveBeenCalledAfter(state.clearAccountData);
  });

  it('should remember the current page when signing in', async () => {
    globalThis.history.replaceState(
      null,
      '',
      '/movies/watchlist?sort=added&ref=trakt-og-switch',
    );

    await useAuth().login();

    expect(state.signinRedirect).toHaveBeenCalledWith(
      expect.objectContaining({ state: '/movies/watchlist?sort=added' }),
    );
  });
});
