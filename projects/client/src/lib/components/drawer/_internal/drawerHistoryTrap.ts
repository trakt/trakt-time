import { goto, pushState, replaceState } from '$app/navigation';
import { page } from '$app/state';

type TrapEntry = {
  id: string;
  onPop: () => void;
  onBrowserTransition?: () => void;
};

let entries: ReadonlyArray<TrapEntry> = [];
let latestUrl = new URL('about:blank');
let onJumpLanded: (() => void) | undefined;
let pendingPush: Promise<void> = Promise.resolve();
let isRemovalQueued = false;
let ownNavigationHref: string | undefined;

const openIds = () => page.state.drawerTraps ?? [];
const isLive = (id: string) => entries.some((entry) => entry.id === id);
const isOnTop = (id: string) => openIds().at(-1) === id;
const poppedEntries = () => {
  const open = new Set(openIds());
  return entries.filter((entry) => !open.has(entry.id));
};

// SvelteKit resolves the route of a shallow entry before it updates
// `page.state`, which can be after our own popstate listener has run.
const whenPageStateSettles = () =>
  new Promise((resolve) => setTimeout(resolve, 0));

const markOwnNavigation = (url: URL) => {
  ownNavigationHref = url.href;
};

const isOwnNavigation = (url: URL) => {
  if (url.href !== ownNavigationHref) return false;

  ownNavigationHref = undefined;
  return true;
};

const keepLatestUrl = async () => {
  if (page.url.href === latestUrl.href) return;

  markOwnNavigation(latestUrl);
  // eslint-disable-next-line svelte/no-navigation-without-resolve
  await goto(latestUrl, {
    replace: true,
    reset: false,
    state: page.state,
  });
};

const jumpBack = (steps: number, onLanded: () => void) => {
  onJumpLanded = onLanded;
  globalThis.history.go(-steps);
};

const closePopped = (
  popped: ReadonlyArray<TrapEntry>,
  event: PopStateEvent,
) => {
  entries = entries.filter((entry) => !popped.includes(entry));
  if (event.hasUAVisualTransition) {
    popped.forEach((entry) => entry.onBrowserTransition?.());
  }

  keepLatestUrl().then(() =>
    popped
      .slice()
      .reverse()
      .forEach((entry) => entry.onPop()),
  );
};

const handlePop = async (event: PopStateEvent) => {
  if (onJumpLanded) {
    const landed = onJumpLanded;
    onJumpLanded = undefined;
    await whenPageStateSettles();
    landed();
    return;
  }

  const popped = poppedEntries();
  if (popped.length > 0) {
    closePopped(popped, event);
    return;
  }

  await whenPageStateSettles();
  const settled = poppedEntries();
  if (settled.length > 0) closePopped(settled, event);
};

const push = (
  onPop: TrapEntry['onPop'],
  onBrowserTransition?: TrapEntry['onBrowserTransition'],
) => {
  globalThis.addEventListener('popstate', handlePop);

  latestUrl = new URL(page.url.href);
  const entry = { id: crypto.randomUUID(), onPop, onBrowserTransition };
  entries = [...entries, entry];
  pendingPush = pushState('', {
    ...page.state,
    drawerTraps: entries.map(({ id }) => id),
  }).catch(() => undefined);

  return entry.id;
};

const jumpOverRemoved = async () => {
  await pendingPush;
  isRemovalQueued = false;

  const ids = openIds();
  const lastLiveIndex = ids.reduce(
    (last, id, index) => (isLive(id) ? index : last),
    -1,
  );
  const removed = ids.length - (lastLiveIndex + 1);
  if (removed === 0) return;

  latestUrl = new URL(page.url.href);
  jumpBack(removed, keepLatestUrl);
};

const remove = (id: string) => {
  if (!isLive(id)) return;

  entries = entries.filter((entry) => entry.id !== id);
  if (isRemovalQueued) return;

  isRemovalQueued = true;
  queueMicrotask(jumpOverRemoved);
};

const restore = () => {
  latestUrl = new URL(page.url.href);
  const ids = entries.map(({ id }) => id);
  const open = new Set(openIds());
  if (ids.every((id) => open.has(id))) return;

  replaceState('', { ...page.state, drawerTraps: ids }).catch(() => undefined);
};

const activeEntry = () => {
  const top = entries.at(-1);
  return top && isOnTop(top.id) ? top : undefined;
};

const isActive = (id: string) => activeEntry()?.id === id;

const isTrapped = () => activeEntry() !== undefined;

const release = () =>
  new Promise<void>((resolve) => {
    entries = [];

    const steps = openIds().length;
    if (steps === 0) {
      resolve();
      return;
    }

    jumpBack(steps, resolve);
  });

const replaceUrl = (url: URL) => {
  markOwnNavigation(url);
  // eslint-disable-next-line svelte/no-navigation-without-resolve
  return goto(url, {
    replace: true,
    reset: false,
    state: page.state,
  });
};

export const drawerHistoryTrap = {
  push,
  replaceUrl,
  remove,
  release,
  restore,
  markOwnNavigation,
  isOwnNavigation,
  isActive,
  isTrapped,
};
