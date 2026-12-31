import { goto } from '$app/navigation';

type ReplaceSearchParamParams = {
  url: Pick<URL, 'href'>;
  key: string;
  value: string;
};

export function replaceSearchParam({
  url,
  key,
  value,
}: ReplaceSearchParamParams) {
  const next = new URL(url.href);
  next.searchParams.set(key, value);
  return goto(next, { replace: true, reset: false });
}
