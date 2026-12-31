import { ErrorResponse, type User } from 'oidc-client-ts';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createAuthContext } from './createAuthContext.ts';
import { initializeUserManager } from './initializeUserManager.ts';

const state = vi.hoisted(() => ({
  clearAccountData: vi.fn(),
  signinSilent: vi.fn(),
  user: null as unknown,
  onSilentRenewError: (_: Error) => {},
  onUserUnloaded: () => {},
}));

vi.mock('svelte', async (importOriginal) => ({
  ...(await importOriginal<typeof import('svelte')>()),
  onMount: (mount: () => void) => mount(),
  getContext: () => undefined,
  setContext: (_: unknown, value: unknown) => value,
}));

vi.mock('oidc-client-ts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('oidc-client-ts')>()),
  UserManager: class {
    getUser = () => Promise.resolve(state.user as User | null);
    signinSilent = state.signinSilent;
    events = {
      addUserLoaded: () => {},
      addUserUnloaded: (listener: () => void) => {
        state.onUserUnloaded = listener;
      },
      addSilentRenewError: (listener: (error: Error) => void) => {
        state.onSilentRenewError = listener;
      },
    };
  },
}));

vi.mock('../clearAccountData.ts', () => ({
  clearAccountData: state.clearAccountData,
}));

vi.mock('./_internal/postToken.ts', () => ({ postToken: vi.fn() }));

const startWith = async (user: Partial<User> | null) => {
  state.user = user;
  const ctx = createAuthContext({ isAuthorized: !!user, token: null });
  initializeUserManager({ ctx });
  await new Promise((resolve) => setTimeout(resolve, 0));
};

const signedIn = { access_token: 'token', expired: false };
const lapsed = { access_token: 'token', expired: true };

const transientFailures = [
  new TypeError('Failed to fetch'),
  new Error('Too Many Requests (429)'),
  new ErrorResponse({ error: 'server_error' }),
];

describe('store: initializeUserManager', () => {
  beforeEach(() => {
    state.signinSilent.mockReset();
  });

  it.each(transientFailures)(
    'should keep saved data when a renewal at start fails with %s',
    async (failure) => {
      state.signinSilent.mockRejectedValue(failure);

      await startWith(lapsed);

      expect(state.signinSilent).toHaveBeenCalledOnce();
      expect(state.clearAccountData).not.toHaveBeenCalled();
    },
  );

  it.each(transientFailures)(
    'should keep saved data when a background renewal fails with %s',
    async (failure) => {
      await startWith(signedIn);

      state.onSilentRenewError(failure);

      expect(state.clearAccountData).not.toHaveBeenCalled();
    },
  );

  it('should clear saved data when the session is rejected at start', async () => {
    state.signinSilent.mockRejectedValue(
      new ErrorResponse({ error: 'invalid_grant' }),
    );

    await startWith(lapsed);

    expect(state.clearAccountData).toHaveBeenCalledOnce();
  });

  it('should clear saved data when a background renewal is rejected', async () => {
    await startWith(signedIn);

    state.onSilentRenewError(new ErrorResponse({ error: 'invalid_grant' }));

    expect(state.clearAccountData).toHaveBeenCalledOnce();
  });

  it('should clear saved data when the session is removed', async () => {
    await startWith(signedIn);

    state.onUserUnloaded();

    expect(state.clearAccountData).toHaveBeenCalledOnce();
  });

  it('should leave a signed out visitor alone', async () => {
    await startWith(null);

    expect(state.clearAccountData).not.toHaveBeenCalled();
  });
});
