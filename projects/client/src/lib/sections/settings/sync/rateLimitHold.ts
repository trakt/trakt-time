import { BehaviorSubject, distinctUntilChanged, map } from 'rxjs';

const heldRequests = new BehaviorSubject(0);

export const isWaitingOnRateLimit = heldRequests.pipe(
  map((count) => count > 0),
  distinctUntilChanged(),
);

export function createRateLimitHold() {
  let isHeld = false;

  const setHeld = (next: boolean) => {
    if (isHeld === next) return;

    isHeld = next;
    heldRequests.next(heldRequests.value + (next ? 1 : -1));
  };

  return {
    raise: () => setHeld(true),
    release: () => setHeld(false),
  };
}
