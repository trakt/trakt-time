import '$lib/polyfills/at.ts';
import '$lib/polyfills/findLastIndex.ts';
import '$lib/polyfills/toSorted.ts';
import '$lib/polyfills/urlParse.ts';
import { navigating } from '$app/state';
import { canReachPage } from '$lib/features/errors/canReachPage.ts';
import { canReloadForStaleDeploy } from '$lib/features/errors/canReloadForStaleDeploy.ts';
import { isRequestedPage } from '$lib/features/errors/isRequestedPage.ts';
import { safeSessionStorage } from '$lib/utils/storage/safeStorage.ts';
import { time } from '$lib/utils/timing/time.ts';
import { clearNavigationCaches } from '$worker/clearNavigationCaches.ts';
import type { HandleClientError } from '@sveltejs/kit/hooks';

// FIXME remove once we have custom paraglide handling for this
// Remove PARAGLIDE_LOCALE cookie if it appears multiple times
if (typeof document !== 'undefined') {
  const cookies = document.cookie.split(';');
  const localesCookies = cookies.filter((cookie) => {
    const [name] = cookie.trim().split('=');
    return name === 'PARAGLIDE_LOCALE';
  });

  if (localesCookies.length > 1) {
    // Delete all instances of PARAGLIDE_LOCALE
    document.cookie =
      'PARAGLIDE_LOCALE=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
    document.cookie =
      'PARAGLIDE_LOCALE=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=.app.trakt.tv';
    document.cookie =
      'PARAGLIDE_LOCALE=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=app.trakt.tv';
  }
}

const DYNAMIC_IMPORT_RELOAD_KEY = 'dynamic-import-reload';

const DYNAMIC_IMPORT_ERROR_PATTERNS = [
  'Failed to fetch dynamically imported module',
  'error loading dynamically imported module',
  'Importing a module script failed',
  "Importing module '",
  'Unable to preload CSS for',
];

function isDynamicImportError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return DYNAMIC_IMPORT_ERROR_PATTERNS.some((pattern) =>
    message.includes(pattern),
  );
}

const CACHE_CLEANUP_TIMEOUT_MS = time.seconds(3);
const PAGE_CHECK_TIMEOUT_MS = time.seconds(5);

const recovery: { attempt: Promise<boolean> | null } = { attempt: null };

function claimReload(): boolean {
  const now = Date.now();
  const lastReloadAt = safeSessionStorage.getItem(DYNAMIC_IMPORT_RELOAD_KEY);
  if (!canReloadForStaleDeploy({ lastReloadAt, now })) return false;

  safeSessionStorage.setItem(DYNAMIC_IMPORT_RELOAD_KEY, String(now));

  // Blocked storage drops the write, and an unrecorded reload could loop.
  return safeSessionStorage.getItem(DYNAMIC_IMPORT_RELOAD_KEY) === String(now);
}

function toRequestedPage(): string {
  return navigating.to?.url.href ?? window.location.href;
}

function openRequestedPage(): void {
  const destination = toRequestedPage();

  if (destination === window.location.href) {
    window.location.reload();
    return;
  }

  window.location.assign(destination);
}

async function reopenRequestedPage(): Promise<boolean> {
  const isReachable = await canReachPage({
    url: toRequestedPage(),
    timeoutMs: PAGE_CHECK_TIMEOUT_MS,
  });

  if (!isReachable) {
    safeSessionStorage.removeItem(DYNAMIC_IMPORT_RELOAD_KEY);
    recovery.attempt = null;
    return false;
  }

  await Promise.race([
    clearNavigationCaches(),
    new Promise((resolve) => setTimeout(resolve, CACHE_CLEANUP_TIMEOUT_MS)),
  ]);
  openRequestedPage();

  return true;
}

function recoverFromStaleDeploy({
  error,
  target,
}: {
  error: unknown;
  target: URL;
}): Promise<boolean> | undefined {
  if (!isDynamicImportError(error)) return undefined;

  const isRequested = isRequestedPage({
    target,
    current: window.location.href,
    navigatingTo: navigating.to?.url,
  });
  if (!isRequested) return undefined;
  if (recovery.attempt) return recovery.attempt;
  if (!navigator.onLine || !claimReload()) return undefined;

  recovery.attempt = reopenRequestedPage();

  return recovery.attempt;
}

if (typeof window !== 'undefined') {
  window.addEventListener('pageshow', ({ persisted }) => {
    if (persisted) recovery.attempt = null;
  });
}

const holdErrorPage = () => new Promise<never>(() => {});

export const handleError: HandleClientError = ({ error, event }) => {
  const recovering = recoverFromStaleDeploy({ error, target: event.url });

  return recovering?.then((isRecovered) =>
    isRecovered ? holdErrorPage() : undefined,
  );
};
