// The poster files can tag Norwegian with either code, while our locale is `nb`.
const LANGUAGE_ALIASES: Readonly<Record<string, ReadonlyArray<string>>> = {
  nb: ['nb', 'no'],
};

export function toPosterLanguages(locale: string): ReadonlyArray<string> {
  const language = locale.split('-').at(0)?.toLowerCase();
  if (!language || language === 'en') return [];

  return LANGUAGE_ALIASES[language] ?? [language];
}
