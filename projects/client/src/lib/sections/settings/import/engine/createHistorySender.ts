import { createRateLimitHold } from '$lib/sections/settings/sync/rateLimitHold.ts';
import { UnconfirmedSaveError } from '$lib/sections/settings/sync/UnconfirmedSaveError.ts';
import { isNetworkError } from '$lib/utils/requests/isNetworkError.ts';
import { delay } from '$lib/utils/timing/delay.ts';
import { time } from '$lib/utils/timing/time.ts';
import type { HistoryAddRequest } from '@trakt/api';
import { countPayloadPlays } from './countPayloadPlays.ts';
import { hasWholeTitles } from './hasWholeTitles.ts';

const SERVER_ERROR_WAIT = time.minutes(1);

type SendResponse = { status: number; body?: unknown; headers?: Headers };

type HistorySenderParams = {
  send: (payload: HistoryAddRequest) => Promise<SendResponse>;
  readPlayCount: () => Promise<number | null>;
  signal?: AbortSignal;
};

type LostReply = {
  payload: HistoryAddRequest;
  playsBefore: number | null;
  cause: unknown;
  isServerError: boolean;
};

/**
 * Trakt may have saved a batch whose reply never arrived. Before sending it
 * again, the play count tells whether the first try got through.
 */
export function createHistorySender({
  send,
  readPlayCount,
  signal,
}: HistorySenderParams) {
  let lostReply: LostReply | null = null;
  let hasUnconfirmed = false;

  const waitForServer = async () => {
    const hold = createRateLimitHold();
    hold.raise();
    await delay(SERVER_ERROR_WAIT, signal).finally(hold.release);
  };

  const isAlreadySaved = async ({
    payload,
    playsBefore,
    cause,
    isServerError,
  }: LostReply) => {
    if (isServerError) await waitForServer();

    const playsAfter = await readPlayCount();
    if (playsBefore == null || playsAfter == null) {
      throw new UnconfirmedSaveError(cause);
    }

    const added = playsAfter - playsBefore;
    if (added === 0) return false;
    if (added >= countPayloadPlays(payload) && !hasWholeTitles(payload)) {
      return true;
    }
    throw new UnconfirmedSaveError(cause);
  };

  const sendOnce = async (payload: HistoryAddRequest) => {
    const previous = lostReply?.payload === payload ? lostReply : null;
    if (lostReply && !previous) {
      hasUnconfirmed = true;
      lostReply = null;
    }

    if (previous && (await isAlreadySaved(previous))) {
      lostReply = null;
      return { status: 201 };
    }

    const playsBefore = previous?.playsBefore ?? (await readPlayCount());
    const remember = (cause: unknown, isServerError: boolean) => {
      lostReply = { payload, playsBefore, cause, isServerError };
    };

    signal?.throwIfAborted();

    try {
      const response = await send(payload);
      if (response.status >= 500) remember(response, true);
      if (response.status < 300) lostReply = null;
      return response;
    } catch (error) {
      remember(error, !isNetworkError(error));
      throw error;
    }
  };

  return {
    send: sendOnce,
    hasUnconfirmedPlays: () => hasUnconfirmed || lostReply != null,
  };
}
