import { isTraktPageHost, toAppPath } from '../url/toAppPath.ts';

const MARKDOWN_LINK = /\[([^\]\n]+)\]\(([^)\s]+)\)/g;

function toLocalPath(href: string): string | null | undefined {
  const url = URL.parse(href);
  if (!url || !isTraktPageHost(url.hostname)) return undefined;

  return toAppPath(url.pathname);
}

export function toLocalMarkdownLinks(text: string): string {
  return text.replace(MARKDOWN_LINK, (link, label: string, href: string) => {
    const path = toLocalPath(href);

    if (path === undefined) return link;
    if (path === null) return label;

    return `[${label}](${path})`;
  });
}
