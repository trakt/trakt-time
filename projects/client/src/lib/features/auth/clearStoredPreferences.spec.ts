import { beforeEach, describe, expect, it } from 'vitest';
import { clearStoredPreferences } from './clearStoredPreferences.ts';

const createStorage = (entries: Record<string, string>): Storage => {
  const values = new Map(Object.entries(entries));

  return {
    get length() {
      return values.size;
    },
    key: (index) => [...values.keys()].at(index) ?? null,
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => void values.set(key, value),
    removeItem: (key) => void values.delete(key),
    clear: () => values.clear(),
  };
};

describe('util: clearStoredPreferences', () => {
  let storage: Storage;

  beforeEach(() => {
    storage = createStorage({
      'trakt-rating-overrides': '{}',
      'trakt-global-filters': '{}',
      'trakt-global-filters-mode': 'advanced',
      'trakt-delight-milestone-baseline': '{}',
      'trakt-delights-fired': '[]',
      rate_now_toast_dismissed: '{}',
      'recommended-show-order': '{}',
      'recommended-movie-genres-drama-order': '{}',
      'trakt-profile-header': 'poster',
      'trakt-feature-flags': '{}',
    });
  });

  it('should remove what belongs to the account and keep device settings', () => {
    clearStoredPreferences(storage);

    const left = Array.from({ length: storage.length }, (_, i) =>
      storage.key(i),
    );
    expect(left).toEqual(['trakt-profile-header', 'trakt-feature-flags']);
  });
});
