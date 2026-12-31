type PageRequest = {
  url: string;
  timeoutMs: number;
  fetch?: typeof globalThis.fetch;
};

export function canReachPage({
  url,
  timeoutMs,
  fetch = globalThis.fetch,
}: PageRequest): Promise<boolean> {
  const answered = fetch(url, { cache: 'no-store' })
    .then(({ status }) => status < 500)
    .catch(() => false);
  const timedOut = new Promise<boolean>((resolve) =>
    setTimeout(() => resolve(false), timeoutMs),
  );

  return Promise.race([answered, timedOut]);
}
