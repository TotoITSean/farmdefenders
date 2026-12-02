/**
 * Loading of gettext .po catalogs (build time only).
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { po, type GetTextTranslation, type GetTextTranslations } from 'gettext-parser';
import { parsePluralForms, type PluralRule } from '../lib/plural';
import type { Locale } from './locales';

export const LOCALES_DIR = join(import.meta.dirname, '..', '..', 'locales');
export const POT_FILE = join(LOCALES_DIR, 'messages.pot');

export function poPath(locale: Locale | string): string {
  const code = typeof locale === 'string' ? locale : locale.code;
  return join(LOCALES_DIR, `${code}.po`);
}

export function entryKey(msgid: string, msgctxt?: string): string {
  return msgctxt ? `${msgctxt}\u0004${msgid}` : msgid;
}

export function isFuzzy(entry: GetTextTranslation): boolean {
  return /(^|,)\s*fuzzy\s*(,|$)/.test(entry.comments?.flag ?? '');
}

export interface Catalog {
  code: string;
  headers: Record<string, string>;
  plural: PluralRule;
  /** Translated entries only (untranslated and fuzzy entries are skipped). */
  entries: Map<string, string[]>;
}

/** Iterates over every non-header, non-obsolete entry of a parsed catalog. */
export function* catalogEntries(parsed: GetTextTranslations): Generator<GetTextTranslation> {
  for (const [ctx, group] of Object.entries(parsed.translations)) {
    for (const [msgid, entry] of Object.entries(group)) {
      if (ctx === '' && msgid === '') continue; // header
      yield entry;
    }
  }
}

/**
 * Parses a .po/.pot file. Validation (duplicate entries, plural form counts)
 * is on by default; it must be off for the .pot template, whose
 * Plural-Forms header is a placeholder.
 */
export function parseCatalogFile(file: string, validation = !file.endsWith('.pot')): GetTextTranslations {
  return po.parse(readFileSync(file), { validation });
}

/** Loads the catalog for a locale, or returns null if there is none (e.g. the source locale). */
export function loadCatalog(locale: Locale): Catalog | null {
  const file = poPath(locale);
  if (!existsSync(file)) return null;
  const parsed = parseCatalogFile(file);
  const pluralHeader = parsed.headers['Plural-Forms'] ?? locale.pluralForms;
  const entries = new Map<string, string[]>();
  for (const entry of catalogEntries(parsed)) {
    if (isFuzzy(entry) || entry.obsolete) continue;
    if (!entry.msgstr.length || entry.msgstr.some((s) => s === '')) continue;
    entries.set(entryKey(entry.msgid, entry.msgctxt || undefined), entry.msgstr);
  }
  return { code: locale.code, headers: parsed.headers, plural: parsePluralForms(pluralHeader), entries };
}
