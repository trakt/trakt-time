const BASE_ORIGIN = 'https://trakt.invalid';
const AUTH_PATHS = ['/callback', '/silent-redirect'];

function isAuthPath(pathname: string) {
  return AUTH_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

export function toLoginReturnPath(value: unknown): string | null {
  if (typeof value !== 'string' || !value.startsWith('/')) return null;

  const url = URL.parse(value, BASE_ORIGIN);
  if (url?.origin !== BASE_ORIGIN) return null;
  if (isAuthPath(url.pathname)) return null;

  const path = `${url.pathname}${url.search}`;

  // Dot segments can collapse into a leading "//", which names another host.
  return URL.parse(path, BASE_ORIGIN)?.origin === BASE_ORIGIN ? path : null;
}
