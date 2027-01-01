import { isNetworkError } from '$lib/utils/requests/isNetworkError.ts';
import { retryDelay } from '$lib/utils/retry/retryDelay.ts';
import { delay } from '$lib/utils/timing/delay.ts';
import { time } from '$lib/utils/timing/time.ts';
import { assertSuccessfulResponse } from './assertSuccessfulResponse.ts';
import { HttpStatusError } from './HttpStatusError.ts';
import { createRateLimitHold } from './rateLimitHold.ts';
import { UnconfirmedSaveError } from './UnconfirmedSaveError.ts';

const MAX_FAILURES = 3;
const FALLBACK_RATE_LIMIT_WAIT = time.minutes(1);
const MIN_RATE_LIMIT_WAIT = time.seconds(1);
const MAX_RATE_LIMIT_WAIT = time.minutes(15);

type AttemptState = {
  failures: number;
  waited: number;
};

function isStatusError(err: unknown): err is Response | HttpStatusError {
  return err instanceof Response || err instanceof HttpStatusError;
}

function toRetryAfter(headers: Headers | undefined): number {
  const seconds = parseFloat(headers?.get('Retry-After') ?? '');
  if (isNaN(seconds)) return FALLBACK_RATE_LIMIT_WAIT;

  return Math.max(MIN_RATE_LIMIT_WAIT, time.seconds(seconds));
}

function toRateLimitWait(err: unknown): number | null {
  if (!isStatusError(err)) return null;
  if (err.status === 429) return toRetryAfter(err.headers);

  const isThrottled = err.status === 420 && err.headers?.has('Retry-After');
  return isThrottled ? toRetryAfter(err.headers) : null;
}

type NextAttempt = {
  wait: number;
  isHeldUp: boolean;
  state: AttemptState;
};

function toNextAttempt(err: unknown, state: AttemptState): NextAttempt | null {
  if (err instanceof UnconfirmedSaveError) return null;

  const rateLimitWait = toRateLimitWait(err);

  if (rateLimitWait != null) {
    const waited = state.waited + rateLimitWait;
    return waited > MAX_RATE_LIMIT_WAIT
      ? null
      : {
          wait: rateLimitWait,
          isHeldUp: true,
          state: { ...state, waited },
        };
  }

  const failures = state.failures + 1;
  if (failures >= MAX_FAILURES) return null;

  const isDisconnected = isNetworkError(err);
  return {
    wait: isDisconnected ? FALLBACK_RATE_LIMIT_WAIT : retryDelay(failures - 1),
    isHeldUp: isDisconnected,
    state: { ...state, failures },
  };
}

type AttemptParams<T> = {
  fn: () => Promise<T>;
  signal?: AbortSignal;
  state: AttemptState;
  onRateLimit: () => void;
};

async function attempt<T>({
  fn,
  signal,
  state,
  onRateLimit,
}: AttemptParams<T>): Promise<T> {
  signal?.throwIfAborted();

  try {
    return assertSuccessfulResponse(await fn());
  } catch (err) {
    const next = toNextAttempt(err, state);
    if (!next) throw err;
    if (next.isHeldUp) onRateLimit();

    await delay(next.wait, signal);
    return attempt({ fn, signal, state: next.state, onRateLimit });
  }
}

export async function retryWithRateLimit<T>(
  fn: () => Promise<T>,
  signal?: AbortSignal,
): Promise<T> {
  const hold = createRateLimitHold();

  try {
    return await attempt({
      fn,
      signal,
      state: { failures: 0, waited: 0 },
      onRateLimit: hold.raise,
    });
  } finally {
    hold.release();
  }
}
