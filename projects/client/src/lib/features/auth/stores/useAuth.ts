import { getLocale } from '$lib/features/i18n/index.ts';
import { InvalidateAction } from '$lib/requests/models/InvalidateAction.ts';
import { useInvalidator } from '$lib/stores/useInvalidator.ts';
import { error as printError } from '$lib/utils/console/print.ts';
import { retry } from '$lib/utils/retry/retry.ts';
import { WorkerMessage } from '$worker/WorkerMessage.ts';
import { workerRequest } from '$worker/workerRequest.ts';
import { clearAccountData } from '../clearAccountData.ts';
import { toLoginReturnPath } from '../toLoginReturnPath.ts';
import { setToken } from '../token/index.ts';
import { getAuthContext } from './getAuthContext.ts';
import { getUserManager } from './userManager.ts';
import type { UserManager } from 'oidc-client-ts';

function revokeTokens(manager: UserManager | null) {
  if (!manager) return Promise.resolve();

  return retry(() => manager.revokeTokens()).catch((error) => {
    printError('Failed to revoke tokens on logout:', error);
  });
}

function endProviderSession(manager: UserManager | null) {
  const origin = globalThis.window?.location?.origin;

  return manager
    ?.signoutRedirect({ post_logout_redirect_uri: origin })
    .catch((error) => {
      printError('Failed to end the provider session on logout:', error);
      globalThis.window?.location?.replace(origin ?? '/');
    });
}

const AUTO_SIGNIN_PARAM = 'ref';

function toCurrentReturnPath() {
  const url = new URL(globalThis.window.location.href);
  url.searchParams.delete(AUTO_SIGNIN_PARAM);

  return toLoginReturnPath(`${url.pathname}${url.search}`);
}

export function useAuth() {
  const { isAuthorized } = getAuthContext();
  const { invalidate } = useInvalidator();

  const logout = async () => {
    const manager = getUserManager();

    await revokeTokens(manager);

    setToken(null);
    isAuthorized.next(false);

    await invalidate(InvalidateAction.Auth);
    await workerRequest(WorkerMessage.CacheBust);
    await clearAccountData();

    // End the session at the provider (RP-initiated logout) so it's a real
    // logout, not just a local token revoke. signoutRedirect clears the local
    // user and navigates, returning to this origin.
    await endProviderSession(manager);
  };

  const login = async () => {
    const manager = getUserManager();
    const [language, region] = getLocale().split('-');
    const lang = region ? `${language}-${region.toUpperCase()}` : language;

    await manager?.signinRedirect({
      state: toCurrentReturnPath() ?? undefined,
      extraQueryParams: {
        hide_email_form: 'true',
        lang,
      },
    });
  };

  return {
    isAuthorized,
    logout,
    login,
  };
}
