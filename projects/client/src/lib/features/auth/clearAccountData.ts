import { clearPersistedQueries } from '$lib/features/query/clearPersistedQueries.ts';
import { time } from '$lib/utils/timing/time.ts';
import { clearNavigationCaches } from '$worker/clearNavigationCaches.ts';
import { clearStoredPreferences } from './clearStoredPreferences.ts';

const CLEANUP_TIMEOUT_MS = time.seconds(3);

export async function clearAccountData(): Promise<void> {
  clearStoredPreferences();

  await Promise.race([
    Promise.all([clearPersistedQueries(), clearNavigationCaches()]),
    new Promise((resolve) => setTimeout(resolve, CLEANUP_TIMEOUT_MS)),
  ]);
}
