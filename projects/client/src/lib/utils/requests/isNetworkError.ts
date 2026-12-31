// fetch() rejects with a TypeError when a request never completes; HTTP error statuses resolve.
export function isNetworkError(candidate: unknown): boolean {
  return candidate instanceof TypeError;
}
