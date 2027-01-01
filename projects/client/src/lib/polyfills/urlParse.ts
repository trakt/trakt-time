if (typeof URL.parse !== 'function') {
  Object.defineProperty(URL, 'parse', {
    value(url: string | URL, base?: string | URL): URL | null {
      try {
        return new URL(url, base);
      } catch {
        return null;
      }
    },
    writable: true,
    configurable: true,
  });
}
