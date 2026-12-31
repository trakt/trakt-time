import { NOOP_FN } from '$lib/utils/constants.ts';
import type { ActionReturn } from 'svelte/action';

type Callback = () => void;

type WhenInViewportParams =
  | Callback
  | {
      readonly callback: Callback;
      readonly rootMargin?: string;
      readonly requiresObserver?: boolean;
    };

export function whenInViewport(
  element: HTMLElement,
  params: WhenInViewportParams,
): ActionReturn<WhenInViewportParams> {
  const { callback, rootMargin, requiresObserver } =
    typeof params === 'function'
      ? { callback: params, rootMargin: undefined, requiresObserver: false }
      : params;

  if (typeof IntersectionObserver === 'undefined') {
    if (!requiresObserver) callback();
    return { destroy: NOOP_FN };
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          callback();
          queueMicrotask(() => observer.disconnect());
        }
      });
    },
    { threshold: 0.1, rootMargin },
  );

  if (element) {
    observer.observe(element);
  }

  return {
    destroy: () => {
      observer.disconnect();
    },
  };
}
