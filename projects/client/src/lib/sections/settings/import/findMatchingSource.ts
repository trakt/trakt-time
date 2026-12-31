import type { ImportSource } from './ImportTypes.ts';
import { getParser } from './parsers/getParser.ts';

const SOURCES_STRICTEST_FIRST: ReadonlyArray<ImportSource> = [
  'imdb',
  'letterboxd',
  'tvtime',
  'trakt-json',
  'trakt-csv',
];

type FindMatchingSourceParams = {
  files: ReadonlyArray<File>;
  failedSource: ImportSource;
};

async function canImport(source: ImportSource, files: ReadonlyArray<File>) {
  const parser = getParser(source);
  if (!parser.canParse(files)) return false;

  try {
    const items = await parser.parse(files);
    const isTvTimeReadingOnlyRatings =
      source === 'tvtime' && items.every(({ action }) => action === 'ratings');

    return items.length > 0 && !isTvTimeReadingOnlyRatings;
  } catch {
    return false;
  }
}

export async function findMatchingSource({
  files,
  failedSource,
}: FindMatchingSourceParams): Promise<ImportSource | null> {
  for (const source of SOURCES_STRICTEST_FIRST) {
    if (source !== failedSource && (await canImport(source, files))) {
      return source;
    }
  }
  return null;
}
