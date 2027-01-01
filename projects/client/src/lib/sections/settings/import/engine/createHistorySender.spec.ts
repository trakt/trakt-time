import { time } from '$lib/utils/timing/time.ts';
import type { HistoryAddRequest } from '@trakt/api';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { retryWithRateLimit } from '../../sync/retryWithRateLimit.ts';
import { createHistorySender } from './createHistorySender.ts';

const payload = {
  movies: [{ ids: { trakt: 1 } }, { ids: { trakt: 2 } }],
} as HistoryAddRequest;

const dropped = () => Promise.reject(new TypeError('Failed to fetch'));
const saved = () => Promise.resolve({ status: 201, body: {} });
const failed = (status: number) => () => Promise.resolve({ status });

type Scenario = {
  replies: ReadonlyArray<() => Promise<{ status: number; body?: unknown }>>;
  counts: ReadonlyArray<number | null | Error>;
  body?: HistoryAddRequest;
};

const run = async ({ replies, counts, body = payload }: Scenario) => {
  const send = vi.fn();
  replies.forEach((reply) => send.mockImplementationOnce(reply));
  const readPlayCount = vi.fn();
  counts.forEach((count) =>
    count instanceof Error
      ? readPlayCount.mockRejectedValueOnce(count)
      : readPlayCount.mockResolvedValueOnce(count),
  );

  const sender = createHistorySender({ send, readPlayCount });
  const outcome = retryWithRateLimit(() => sender.send(body)).then(
    () => 'saved',
    (error: Error) => error.name,
  );
  await vi.advanceTimersByTimeAsync(time.minutes(20));

  return {
    outcome: await outcome,
    sends: send.mock.calls.length,
    isUnconfirmed: sender.hasUnconfirmedPlays(),
  };
};

describe('import: createHistorySender', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('should send once when the reply arrives', async () => {
    const result = await run({ replies: [saved], counts: [10] });

    expect(result).toEqual({
      outcome: 'saved',
      sends: 1,
      isUnconfirmed: false,
    });
  });

  it('should not send again when the lost batch was saved', async () => {
    const result = await run({ replies: [dropped], counts: [10, 12] });

    expect(result).toEqual({
      outcome: 'saved',
      sends: 1,
      isUnconfirmed: false,
    });
  });

  it('should send again when nothing was saved', async () => {
    const result = await run({ replies: [dropped, saved], counts: [10, 10] });

    expect(result).toEqual({
      outcome: 'saved',
      sends: 2,
      isUnconfirmed: false,
    });
  });

  it('should stop when only some plays may be saved', async () => {
    const result = await run({ replies: [dropped], counts: [10, 11] });

    expect(result).toEqual({
      outcome: 'UnconfirmedSaveError',
      sends: 1,
      isUnconfirmed: true,
    });
  });

  it('should stop when the play count cannot be read', async () => {
    const result = await run({ replies: [dropped], counts: [null, 12] });

    expect(result).toEqual({
      outcome: 'UnconfirmedSaveError',
      sends: 1,
      isUnconfirmed: true,
    });
  });

  it('should compare every retry with the count from before the first try', async () => {
    const result = await run({
      replies: [dropped, dropped],
      counts: [10, 10, 12],
    });

    expect(result).toEqual({
      outcome: 'saved',
      sends: 2,
      isUnconfirmed: false,
    });
  });

  it('should check after a server error too', async () => {
    const result = await run({ replies: [failed(504)], counts: [10, 12] });

    expect(result).toEqual({
      outcome: 'saved',
      sends: 1,
      isUnconfirmed: false,
    });
  });

  it('should send again after a rate limit without checking', async () => {
    const result = await run({
      replies: [failed(429), saved],
      counts: [10, 10],
    });

    expect(result).toEqual({
      outcome: 'saved',
      sends: 2,
      isUnconfirmed: false,
    });
  });

  const offline = new TypeError('Failed to fetch');
  const once = { outcome: 'saved', sends: 1, isUnconfirmed: false };
  const twice = { ...once, sends: 2 };

  it('should keep trying while the connection stays down', async () => {
    const result = await run({
      replies: [dropped, saved],
      counts: [10, offline, 10],
    });

    expect(result).toEqual(twice);
  });

  it('should wait for the connection before the first send', async () => {
    const result = await run({ replies: [saved], counts: [offline, 10] });

    expect(result).toEqual(once);
  });

  it('should check after a reply that cannot be read', async () => {
    const garbled = () => Promise.reject(new SyntaxError('Unexpected token'));
    const result = await run({ replies: [garbled], counts: [10, 12] });

    expect(result).toEqual(once);
  });

  it('should keep the first count when a retry is rate limited', async () => {
    const result = await run({
      replies: [dropped, failed(429)],
      counts: [10, 10, 12],
    });

    expect(result).toEqual(twice);
  });

  it('should not call a whole show saved when other titles may be missing', async () => {
    const body = {
      shows: [{ ids: { trakt: 5 } }],
      movies: [{ ids: { trakt: 1 } }],
    } as HistoryAddRequest;
    const result = await run({ replies: [dropped], counts: [10, 40], body });

    expect(result).toEqual({
      outcome: 'UnconfirmedSaveError',
      sends: 1,
      isUnconfirmed: true,
    });
  });

  it('should not send once the import is cancelled', async () => {
    const controller = new AbortController();
    const send = vi.fn();
    const sender = createHistorySender({
      send,
      readPlayCount: () => {
        controller.abort();
        return Promise.resolve(10);
      },
      signal: controller.signal,
    });

    await expect(sender.send(payload)).rejects.toBeDefined();
    expect(send).not.toHaveBeenCalled();
    expect(sender.hasUnconfirmedPlays()).toBe(false);
  });
});
