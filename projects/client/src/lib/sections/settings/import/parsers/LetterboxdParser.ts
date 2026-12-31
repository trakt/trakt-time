import { unzipSync } from 'fflate';
import type { UniversalImportItem } from '../ImportTypes.ts';
import type { FileParser } from './ParserInterface.ts';
import { isValidItem } from './utils/isValidItem.ts';
import { parseCsvText } from './utils/parseCsvText.ts';
import { toImportISOString } from './utils/toImportISOString.ts';

type LetterboxdDiaryRow = {
  Date?: string;
  Name?: string;
  Year?: string;
  'Letterboxd URI'?: string;
  Rating?: string;
  'Watched Date'?: string;
  Rewatch?: string;
};

type LetterboxdRatingsRow = {
  Date?: string;
  Name?: string;
  Year?: string;
  'Letterboxd URI'?: string;
  Rating?: string;
};

type LetterboxdWatchedRow = {
  Date?: string;
  Name?: string;
  Year?: string;
  'Letterboxd URI'?: string;
};

type LetterboxdWatchlistRow = {
  Date?: string;
  Name?: string;
  Year?: string;
  'Letterboxd URI'?: string;
};

function parseDiaryRow(row: LetterboxdDiaryRow): UniversalImportItem | null {
  if (!row.Name) return null;

  const year = row.Year ? parseInt(row.Year, 10) : undefined;
  const watchedAt = toImportISOString(row['Watched Date']);
  const rating = row.Rating ? parseFloat(row.Rating) * 2 : undefined;

  return {
    action: 'history',
    type: 'movie',
    ids: {},
    title: row.Name,
    year,
    watched_at: watchedAt,
    rating: rating && rating >= 1 ? Math.round(rating) : undefined,
  };
}

function parseRatingsRow(
  row: LetterboxdRatingsRow,
): UniversalImportItem | null {
  if (!row.Name) return null;

  const rating = row.Rating ? parseFloat(row.Rating) * 2 : undefined;

  return {
    action: 'ratings',
    type: 'movie',
    ids: {},
    title: row.Name,
    year: row.Year ? parseInt(row.Year, 10) : undefined,
    rating: rating && rating >= 1 ? Math.round(rating) : undefined,
    rated_at: toImportISOString(row.Date),
  };
}

function parseWatchedRow(
  row: LetterboxdWatchedRow,
): UniversalImportItem | null {
  if (!row.Name) return null;

  return {
    action: 'history',
    type: 'movie',
    ids: {},
    title: row.Name,
    year: row.Year ? parseInt(row.Year, 10) : undefined,
    watched_at: toImportISOString(row.Date),
  };
}

function parseWatchlistRow(
  row: LetterboxdWatchlistRow,
): UniversalImportItem | null {
  if (!row.Name) return null;

  return {
    action: 'watchlist',
    type: 'movie',
    ids: {},
    title: row.Name,
    year: row.Year ? parseInt(row.Year, 10) : undefined,
  };
}

const EXPORT_FILES = [
  'diary.csv',
  'watched.csv',
  'ratings.csv',
  'watchlist.csv',
];

const IGNORED_FOLDERS = ['deleted', 'orphaned'];

function isExportFile(path: string): boolean {
  const segments = path.split('/');

  return (
    EXPORT_FILES.includes(segments.at(-1) ?? '') &&
    !IGNORED_FOLDERS.includes(segments.at(-2) ?? '')
  );
}

function toDepth(path: string): number {
  return path.split('/').length;
}

function toExportRoot(paths: ReadonlyArray<string>): string {
  const roots = paths
    .filter(isExportFile)
    .map((path) => path.slice(0, path.lastIndexOf('/') + 1));

  return roots.reduce(
    (shallowest, root) =>
      toDepth(root) < toDepth(shallowest) ? root : shallowest,
    roots.at(0) ?? '',
  );
}

async function readZipTexts(file: File): Promise<Record<string, string>> {
  const buffer = await file.arrayBuffer();
  const unzipped = unzipSync(new Uint8Array(buffer));
  const decoder = new TextDecoder('utf-8');

  const root = toExportRoot(Object.keys(unzipped));

  const csvTexts: Record<string, string> = {};
  for (const [filename, data] of Object.entries(unzipped)) {
    if (!filename.startsWith(root)) continue;
    csvTexts[filename.slice(root.length)] = decoder.decode(data);
  }

  return csvTexts;
}

function isZip(file: File): boolean {
  return file.name.toLowerCase().endsWith('.zip');
}

function isCsv(file: File): boolean {
  return file.name.toLowerCase().endsWith('.csv');
}

function toExportFile(fileName: string): string | undefined {
  return EXPORT_FILES.find((exportFile) =>
    fileName.toLowerCase().startsWith(exportFile.replace('.csv', '')),
  );
}

function hasLetterboxdHeader(text: string): boolean {
  return text.split('\n', 1).at(0)?.includes('Letterboxd URI') === true;
}

async function readCsvTexts(
  files: ReadonlyArray<File>,
): Promise<Record<string, string>> {
  const entries = await Promise.all(
    files.map(async (file) => {
      const exportFile = toExportFile(file.name);
      if (!exportFile) return [];

      const text = await file.text();
      return hasLetterboxdHeader(text) ? [[exportFile, text]] : [];
    }),
  );

  return Object.fromEntries(entries.flat());
}

async function parseExportTexts(
  csvTexts: Record<string, string>,
): Promise<UniversalImportItem[]> {
  const items: UniversalImportItem[] = [];
  const diaryNames = new Set<string>();

  if (csvTexts['diary.csv']) {
    const rows = (await parseCsvText(
      csvTexts['diary.csv'],
    )) as LetterboxdDiaryRow[];
    const diaryItems = rows
      .map(parseDiaryRow)
      .filter((r): r is UniversalImportItem => r !== null)
      .filter(isValidItem);

    for (const item of diaryItems) {
      if (item.title) diaryNames.add(item.title);
    }

    items.push(...diaryItems);
  }

  if (csvTexts['watched.csv']) {
    const rows = (await parseCsvText(
      csvTexts['watched.csv'],
    )) as LetterboxdWatchedRow[];
    items.push(
      ...rows
        .map(parseWatchedRow)
        .filter((r): r is UniversalImportItem => r !== null)
        .filter(isValidItem)
        .filter((r) => !diaryNames.has(r.title ?? '')),
    );
  }

  if (csvTexts['ratings.csv']) {
    const rows = (await parseCsvText(
      csvTexts['ratings.csv'],
    )) as LetterboxdRatingsRow[];
    items.push(
      ...rows
        .map(parseRatingsRow)
        .filter((r): r is UniversalImportItem => r !== null)
        .filter(isValidItem),
    );
  }

  if (csvTexts['watchlist.csv']) {
    const rows = (await parseCsvText(
      csvTexts['watchlist.csv'],
    )) as LetterboxdWatchlistRow[];
    items.push(
      ...rows
        .map(parseWatchlistRow)
        .filter((r): r is UniversalImportItem => r !== null)
        .filter(isValidItem),
    );
  }

  return items;
}

export const LetterboxdParser: FileParser = {
  name: 'Letterboxd',

  canParse(files) {
    if (files.length === 0) return false;
    return files.every(isCsv) || (files.length === 1 && files.every(isZip));
  },

  async parse(files) {
    const zip = files.find(isZip);
    const csvTexts = zip ? await readZipTexts(zip) : await readCsvTexts(files);
    return await parseExportTexts(csvTexts);
  },
};
