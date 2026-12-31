import { safeLocalStorage } from '$lib/utils/storage/safeStorage.ts';

const ACCOUNT_KEYS: ReadonlySet<string> = new Set([
  'trakt-rating-overrides',
  'trakt-global-filters',
  'trakt-global-filters-mode',
  'trakt-delight-milestone-baseline',
  'trakt-delights-fired',
  'rate_now_toast_dismissed',
]);

const RECOMMENDED_ORDER_KEY = /^recommended-.+-order$/;

export function clearStoredPreferences(
  storage: Storage = safeLocalStorage,
): void {
  const keys = Array.from({ length: storage.length }, (_, index) =>
    storage.key(index),
  );

  keys
    .filter((key) => key != null)
    .filter((key) => ACCOUNT_KEYS.has(key) || RECOMMENDED_ORDER_KEY.test(key))
    .forEach((key) => storage.removeItem(key));
}
