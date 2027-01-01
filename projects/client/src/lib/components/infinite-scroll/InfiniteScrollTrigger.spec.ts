import { render } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import InfiniteScrollTrigger from './InfiniteScrollTrigger.svelte';

describe('InfiniteScrollTrigger', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('should render without loading when IntersectionObserver is missing', () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    const onload = vi.fn();

    const { container } = render(InfiniteScrollTrigger, {
      hasMore: true,
      isLoading: false,
      count: 10,
      onload,
    });
    flushSync();

    expect(container.querySelector('.infinite-scroll-trigger')).not.toBeNull();
    expect(onload).not.toHaveBeenCalled();
  });
});
