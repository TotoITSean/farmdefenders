/**
 * npm run i18n:check — validates every locales/<code>.po against
 * locales/messages.pot.
 *
 * Errors (always fail):
 *   - the file does not parse, or has duplicate entries
 *   - Language / Content-Type (UTF-8) / Plural-Forms headers missing or wrong
 *   - a translation drops, adds or renames a {placeholder} or <tag>
 *   - unbalanced <tags>
 *   - a plural entry without exactly nplurals forms
 *
 * Warnings (fail only with --strict):
 *   - untranslated or fuzzy entries (the site shows English for them)
 *   - entries missing from the .po (run npm run i18n:extract)
 *
 *   --strict        treat warnings as errors
 *   --locale=fr,ar  only check these locales
 */
import { existsSync } from 'node:fs';
import { relative } from 'node:path';
import type { GetTextTranslation } from 'gettext-parser';
import { POT_FILE, catalogEntries, entryKey, isFuzzy, parseCatalogFile, poPath } from '../src/i18n/catalog';
import { LOCALES, SOURCE_LOCALE } from '../src/i18n/locales';
import { checkTagBalance, placeholdersOf, tagsOf } from '../src/lib/message-format';
import { parsePluralForms } from '../src/lib/plural';
import { ROOT } from './lib/build';

const STRICT = process.argv.includes('--strict');
const ONLY = process.argv
  .find((a) => a.startsWith('--locale='))
  ?.slice('--locale='.length)
  .split(',')
  .filter(Boolean);
const GITHUB = Boolean(process.env.GITHUB_ACTIONS);

let errors = 0;
let warnings = 0;

function report(level: 'error' | 'warning', file: string, message: string): void {
  if (level === 'error') errors++;
  else warnings++;
  const rel = relative(ROOT, file);
  console.log(GITHUB ? `::${level} file=${rel}::${message}` : `${level === 'error' ? '✖' : '⚠'} ${rel}: ${message}`);
}

const short = (text: string) => (text.length > 70 ? `${text.slice(0, 67)}…` : text);
const same = (a: string[], b: string[]) => a.length === b.length && a.every((v, i) => v === b[i]);

if (!existsSync(POT_FILE)) {
  console.error('locales/messages.pot not found. Run "npm run i18n:extract" first.');
  process.exit(1);
}
const pot = parseCatalogFile(POT_FILE);
const template = new Map<string, GetTextTranslation>();
for (const entry of catalogEntries(pot)) template.set(entryKey(entry.msgid, entry.msgctxt || undefined), entry);

const rows: Array<{ locale: string; translated: number; total: number }> = [];

for (const locale of LOCALES) {
  if (locale.code === SOURCE_LOCALE.code) continue;
  if (ONLY && !ONLY.includes(locale.code)) continue;
  const file = poPath(locale);
  if (!existsSync(file)) {
    report('error', file, 'file is missing (run "npm run i18n:extract")');
    continue;
  }
  let catalog;
  try {
    catalog = parseCatalogFile(file);
  } catch (error) {
    report('error', file, `cannot be parsed: ${(error as Error).message}`);
    continue;
  }

  // Headers.
  const headers = catalog.headers;
  if (headers.Language !== locale.code) {
    report('error', file, `header "Language" should be "${locale.code}" (found "${headers.Language ?? ''}")`);
  }
  if (!/charset=utf-8/i.test(headers['Content-Type'] ?? '')) {
    report('error', file, 'header "Content-Type" must declare charset=UTF-8');
  }
  let nplurals = 0;
  try {
    const rule = parsePluralForms(headers['Plural-Forms'] ?? '');
    nplurals = rule.nplurals;
    const expected = parsePluralForms(locale.pluralForms);
    for (let n = 0; n <= 200; n++) {
      if (rule.select(n) !== expected.select(n)) {
        report('error', file, `"Plural-Forms" differs from the rule configured for ${locale.code} (n=${n})`);
        break;
      }
    }
  } catch (error) {
    report('error', file, `invalid "Plural-Forms" header: ${(error as Error).message}`);
  }

  // Entries.
  const seen = new Set<string>();
  let translated = 0;
  for (const entry of catalogEntries(catalog)) {
    const key = entryKey(entry.msgid, entry.msgctxt || undefined);
    seen.add(key);
    const source = template.get(key);
    if (!source) {
      report('warning', file, `"${short(entry.msgid)}" is not in messages.pot (stale entry; run "npm run i18n:extract")`);
      continue;
    }
    const forms = entry.msgstr;
    const isPlural = Boolean(source.msgid_plural);
    if (isPlural && nplurals && forms.length !== nplurals) {
      report('error', file, `"${short(entry.msgid)}" needs ${nplurals} plural forms, found ${forms.length}`);
    }
    if (!isPlural && entry.msgid_plural) {
      report('error', file, `"${short(entry.msgid)}" has plural forms but the template does not`);
    }
    const empty = forms.length === 0 || forms.some((f) => f === '');
    if (empty) {
      report('warning', file, `untranslated: "${short(entry.msgid)}"`);
      continue;
    }
    if (isFuzzy(entry)) {
      report('warning', file, `fuzzy (needs review, not used): "${short(entry.msgid)}"`);
      continue;
    }
    const expectedVars = [...new Set([...placeholdersOf(source.msgid), ...placeholdersOf(source.msgid_plural ?? '')])].sort();
    const expectedTags = tagsOf(source.msgid);
    forms.forEach((form, index) => {
      const label = forms.length > 1 ? ` (form ${index})` : '';
      const vars = placeholdersOf(form);
      // Singular forms may omit {count} in languages that spell "one" out.
      const required = isPlural ? expectedVars.filter((v) => v !== 'count') : expectedVars;
      const missingVars = required.filter((v) => !vars.includes(v));
      const unknownVars = vars.filter((v) => !expectedVars.includes(v));
      if (missingVars.length || unknownVars.length) {
        report(
          'error',
          file,
          `placeholders differ in "${short(entry.msgid)}"${label}: expected {${expectedVars.join('}, {')}}, found {${vars.join('}, {')}}`,
        );
      }
      if (!same(tagsOf(form), expectedTags)) {
        report('error', file, `tags differ in "${short(entry.msgid)}"${label}: expected <${expectedTags.join('>, <')}>`);
      }
      const balance = checkTagBalance(form);
      if (balance) report('error', file, `"${short(entry.msgid)}"${label}: ${balance}`);
    });
    translated++;
  }
  for (const [key, source] of template) {
    if (!seen.has(key)) report('warning', file, `missing entry: "${short(source.msgid)}" (run "npm run i18n:extract")`);
  }
  rows.push({ locale: locale.code, translated, total: template.size });
}

console.log('\nTranslation status');
for (const row of rows) {
  const pct = row.total ? Math.floor((row.translated / row.total) * 100) : 100;
  console.log(`  ${row.locale.padEnd(4)} ${String(row.translated).padStart(4)}/${row.total}  ${String(pct).padStart(3)}%`);
}
console.log(`\n${errors} error(s), ${warnings} warning(s).`);
if (errors || (STRICT && warnings)) process.exit(1);
