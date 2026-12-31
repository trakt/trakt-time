import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { delay } from './delay.ts';

describe('delay', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('resolves after the given time', async () => {
    const settled = vi.fn();
    delay(1000).then(settled);

    await vi.advanceTimersByTimeAsync(999);
    expect(settled).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);
    expect(settled).toHaveBeenCalledOnce();
  });

  it('rejects as soon as the signal aborts', async () => {
    const controller = new AbortController();
    const result = delay(60_000, controller.signal);
    controller.abort();

    await expect(result).rejects.toBe(controller.signal.reason);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('rejects without waiting when the signal already aborted', async () => {
    const signal = AbortSignal.abort();

    await expect(delay(60_000, signal)).rejects.toBe(signal.reason);
    expect(vi.getTimerCount()).toBe(0);
  });
});
