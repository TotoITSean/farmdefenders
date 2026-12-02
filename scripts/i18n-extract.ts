/**
 * npm run i18n:extract — regenerates locales/messages.pot from the site and
 * merges it into every locales/<code>.po (like xgettext + msgmerge).
 *
 * Strings are discovered by rendering the whole site in the source language
 * with a recording translator, so every string that can appear on a page —
 * including the ones used by browser scripts — ends up in the catalog.
 *
 * Existing translations are kept. New strings are added untranslated.
 * Strings that are no longer used are kept at the end of the .po as
 * obsolete (#~) entries, so no translation work is lost.
 *
 *   --check   do not write anything; exit 1 if the .pot is out of date.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { relative } from 'node:path';
import { po, type GetTextTranslation, type GetTextTranslations } from 'gettext-parser';
import { LOCALES_DIR, POT_FILE, catalogEntries, entryKey, parseCatalogFile, poPath } from '../src/i18n/catalog';
import { LOCALES, SOURCE_LOCALE, type Locale } from '../src/i18n/locales';
import { MessageRecorder, type MessageRecord } from '../src/i18n/translator';
import { renderSite } from '../src/site/build-site';
import { ROOT } from './lib/build';

const CHECK = process.argv.includes('--check');
const PROJECT = 'farmdefenders-site';

function collect(): MessageRecord[] {
  const recorder = new MessageRecorder();
  renderSite({
    siteUrl: 'https://farmdefenders.org/',
    assets: { css: 'assets/styles.css', js: 'assets/main.js' },
    locales: [SOURCE_LOCALE],
    recorder,
  });
  return [...recorder.records.values()];
}

function extractedComment(record: MessageRecord): string {
  const lines = [...record.notes];
  const pages = [...record.pages].sort();
  if (pages.length) lines.push(`Used on: ${pages.join(', ')}`);
  return lines.join('\n');
}

function compile(table: GetTextTranslations, order: Map<string, number>): string {
  const rank = (t: GetTextTranslation) => order.get(entryKey(t.msgid, t.msgctxt || undefined)) ?? Number.MAX_SAFE_INTEGER;
  return po.compile(table, { foldLength: 0, sort: (a, b) => rank(a) - rank(b) }).toString('utf8') + '\n';
}

function addEntry(table: GetTextTranslations, entry: GetTextTranslation, section: 'translations' | 'obsolete' = 'translations'): void {
  const ctx = entry.msgctxt ?? '';
  const target = (table[section] ??= {});
  (target[ctx] ??= {})[entry.msgid] = entry;
}

function baseHeaders(): Record<string, string> {
  return {
    'Project-Id-Version': PROJECT,
    'Report-Msgid-Bugs-To': '',
    'MIME-Version': '1.0',
    'Content-Type': 'text/plain; charset=UTF-8',
    'Content-Transfer-Encoding': '8bit',
  };
}

function buildPot(records: MessageRecord[]): GetTextTranslations {
  const table: GetTextTranslations = {
    charset: 'utf-8',
    headers: { ...baseHeaders(), Language: '', 'Plural-Forms': 'nplurals=INTEGER; plural=EXPRESSION;' },
    translations: { '': { '': { msgid: '', msgstr: [''] } } },
  };
  for (const record of records) {
    const entry: GetTextTranslation = {
      msgid: record.msgid,
      msgstr: record.msgidPlural ? ['', ''] : [''],
      comments: { extracted: extractedComment(record) },
    };
    if (record.msgctxt) entry.msgctxt = record.msgctxt;
    if (record.msgidPlural) entry.msgid_plural = record.msgidPlural;
    addEntry(table, entry);
  }
  return table;
}

function merge(locale: Locale, records: MessageRecord[]): { table: GetTextTranslations; added: number; obsolete: number } {
  const file = poPath(locale);
  const existing = existsSync(file) ? parseCatalogFile(file) : null;
  const previous = new Map<string, GetTextTranslation>();
  if (existing) {
    for (const entry of catalogEntries(existing)) previous.set(entryKey(entry.msgid, entry.msgctxt || undefined), entry);
    for (const group of Object.values(existing.obsolete ?? {})) {
      for (const entry of Object.values(group)) {
        const key = entryKey(entry.msgid, entry.msgctxt || undefined);
        if (!previous.has(key)) previous.set(key, entry);
      }
    }
  }
  const nplurals = Number(/nplurals\s*=\s*(\d+)/.exec(locale.pluralForms)?.[1] ?? 2);
  const headers = {
    ...baseHeaders(),
    'Language-Team': locale.englishName,
    ...(existing?.headers ?? {}),
    Language: locale.code,
    'Plural-Forms': existing?.headers['Plural-Forms'] || locale.pluralForms,
  };
  const table: GetTextTranslations = { charset: 'utf-8', headers, translations: { '': { '': { msgid: '', msgstr: [''] } } } };

  let added = 0;
  const used = new Set<string>();
  for (const record of records) {
    const key = entryKey(record.msgid, record.msgctxt);
    used.add(key);
    const old = previous.get(key);
    const width = record.msgidPlural ? nplurals : 1;
    const msgstr = Array.from({ length: width }, (_, i) => old?.msgstr[i] ?? '');
    if (!old) added++;
    const comments: GetTextTranslation['comments'] = { extracted: extractedComment(record) };
    if (old?.comments?.translator) comments.translator = old.comments.translator;
    if (old?.comments?.flag) comments.flag = old.comments.flag;
    const entry: GetTextTranslation = { msgid: record.msgid, msgstr, comments };
    if (record.msgctxt) entry.msgctxt = record.msgctxt;
    if (record.msgidPlural) entry.msgid_plural = record.msgidPlural;
    addEntry(table, entry);
  }

  let obsolete = 0;
  for (const [key, entry] of previous) {
    if (used.has(key) || entry.msgstr.every((s) => !s)) continue;
    const copy: GetTextTranslation = { msgid: entry.msgid, msgstr: entry.msgstr };
    if (entry.msgctxt) copy.msgctxt = entry.msgctxt;
    if (entry.msgid_plural) copy.msgid_plural = entry.msgid_plural;
    if (entry.comments?.translator) copy.comments = { translator: entry.comments.translator };
    addEntry(table, copy, 'obsolete');
    obsolete++;
  }
  return { table, added, obsolete };
}

const records = collect();
const order = new Map(records.map((r, i) => [entryKey(r.msgid, r.msgctxt), i]));
const pot = compile(buildPot(records), order);

if (CHECK) {
  const current = existsSync(POT_FILE) ? readFileSync(POT_FILE, 'utf8') : '';
  if (current !== pot) {
    const message = 'locales/messages.pot is out of date. Run "npm run i18n:extract" and commit the result.';
    console.error(process.env.GITHUB_ACTIONS ? `::warning file=locales/messages.pot::${message}` : message);
    process.exit(1);
  }
  console.log(`locales/messages.pot is up to date (${records.length} messages).`);
} else {
  mkdirSync(LOCALES_DIR, { recursive: true });
  writeFileSync(POT_FILE, pot);
  console.log(`Wrote ${relative(ROOT, POT_FILE)} (${records.length} messages).`);
  for (const locale of LOCALES) {
    if (locale.code === SOURCE_LOCALE.code) continue;
    const { table, added, obsolete } = merge(locale, records);
    writeFileSync(poPath(locale), compile(table, order));
    console.log(
      `Updated ${relative(ROOT, poPath(locale))}: ${added} new, ${obsolete} obsolete.`,
    );
  }
}
