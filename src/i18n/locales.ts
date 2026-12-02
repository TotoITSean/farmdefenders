/**
 * Locales the site is published in. English is the source language: its
 * pages live at the site root, every other locale under "/<code>/".
 *
 * To add a language: add an entry here, run `npm run i18n:extract`
 * (creates locales/<code>.po), translate it and run `npm run i18n:check`.
 */
export interface Locale {
  /** Catalog file name (locales/<code>.po) and URL segment. */
  code: string;
  /** BCP 47 tag used for <html lang>, hreflang and Intl formatting. */
  tag: string;
  dir: 'ltr' | 'rtl';
  /** Name of the language in that language (shown in the language menu). */
  name: string;
  /** Name in English (used in docs and .po headers). */
  englishName: string;
  /** Open Graph locale. */
  ogLocale: string;
  /** gettext Plural-Forms header for new catalogs. */
  pluralForms: string;
}

export const LOCALES: readonly Locale[] = [
  {
    code: 'en',
    tag: 'en',
    dir: 'ltr',
    name: 'English',
    englishName: 'English',
    ogLocale: 'en_US',
    pluralForms: 'nplurals=2; plural=(n != 1);',
  },
  {
    code: 'fr',
    tag: 'fr',
    dir: 'ltr',
    name: 'Français',
    englishName: 'French',
    ogLocale: 'fr_FR',
    pluralForms: 'nplurals=2; plural=(n > 1);',
  },
  {
    code: 'es',
    tag: 'es',
    dir: 'ltr',
    name: 'Español',
    englishName: 'Spanish',
    ogLocale: 'es_ES',
    pluralForms: 'nplurals=2; plural=(n != 1);',
  },
  {
    code: 'pt',
    tag: 'pt',
    dir: 'ltr',
    name: 'Português',
    englishName: 'Portuguese',
    ogLocale: 'pt_PT',
    pluralForms: 'nplurals=2; plural=(n != 1);',
  },
  {
    code: 'sw',
    tag: 'sw',
    dir: 'ltr',
    name: 'Kiswahili',
    englishName: 'Swahili',
    ogLocale: 'sw_KE',
    pluralForms: 'nplurals=2; plural=(n != 1);',
  },
  {
    code: 'ar',
    tag: 'ar',
    dir: 'rtl',
    name: 'العربية',
    englishName: 'Arabic',
    ogLocale: 'ar_AR',
    pluralForms:
      'nplurals=6; plural=(n==0 ? 0 : n==1 ? 1 : n==2 ? 2 : n%100>=3 && n%100<=10 ? 3 : n%100>=11 ? 4 : 5);',
  },
];

export const SOURCE_LOCALE: Locale = LOCALES[0]!;

export function getLocale(code: string): Locale {
  const locale = LOCALES.find((l) => l.code === code);
  if (!locale) throw new Error(`Unknown locale "${code}"`);
  return locale;
}

/** Path prefix of a locale relative to the site root ("" for the source locale). */
export function localePrefix(locale: Locale): string {
  return locale.code === SOURCE_LOCALE.code ? '' : `${locale.code}/`;
}
