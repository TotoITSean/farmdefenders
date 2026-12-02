import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { html, toPlainText } from '../../src/lib/html';
import { checkTagBalance, interpolate, placeholdersOf, tagsOf } from '../../src/lib/message-format';
import { getLocale } from '../../src/i18n/locales';
import { MessageRecorder, Translator, renderRich } from '../../src/i18n/translator';
import type { Catalog } from '../../src/i18n/catalog';
import { parsePluralForms } from '../../src/lib/plural';

describe('message syntax helpers', () => {
  it('interpolates placeholders and leaves unknown ones', () => {
    assert.equal(interpolate('Hi {name}, {missing}', { name: 'Ada' }), 'Hi Ada, {missing}');
  });

  it('lists placeholders and tags', () => {
    assert.deepEqual(placeholdersOf('{b} and {a} and {b}'), ['a', 'b']);
    assert.deepEqual(tagsOf('Use our <link>databases</link> and <em>x</em>'), ['em', 'link']);
  });

  it('detects unbalanced tags', () => {
    assert.equal(checkTagBalance('<link>ok</link>'), null);
    assert.match(checkTagBalance('<link>oops') ?? '', /unclosed/);
    assert.match(checkTagBalance('<a>x</b>') ?? '', /does not match/);
  });
});

describe('renderRich', () => {
  const link = (inner: ReturnType<typeof html>) => html`<a href="/x">${inner}</a>`;

  it('renders tags through handlers and escapes text', () => {
    const out = renderRich('Read <link>the <b>docs</b></link> & more', { tags: { link } }, String);
    // <b> has no handler, so only its text is kept.
    assert.equal(out.value, 'Read <a href="/x">the docs</a> &amp; more');
  });

  it('never lets a translation inject markup', () => {
    const out = renderRich('<script>alert(1)</script> {name}', { values: { name: '<img onerror=x>' } }, String);
    assert.ok(!out.value.includes('<script'), out.value);
    assert.ok(!out.value.includes('<img'), out.value);
    assert.ok(out.value.includes('&lt;img onerror=x&gt;'));
  });

  it('keeps content of unclosed tags as text', () => {
    assert.equal(toPlainText(renderRich('a <link>b', { tags: { link } }, String)), 'a b');
  });
});

describe('Translator', () => {
  const locale = getLocale('fr');
  const catalog: Catalog = {
    code: 'fr',
    headers: {},
    plural: parsePluralForms(locale.pluralForms),
    entries: new Map([
      ['Hello {name}', ['Bonjour {name}']],
      ['{count} file', ['{count} fichier', '{count} fichiers']],
      ['button\u0004Search', ['Rechercher']],
    ]),
  };

  it('translates, interpolates and falls back to English', () => {
    const i18n = new Translator(locale, catalog);
    assert.equal(i18n.t('Hello {name}', { values: { name: 'Ada' } }), 'Bonjour Ada');
    assert.equal(i18n.t('Search', { ctx: 'button' }), 'Rechercher');
    assert.equal(i18n.t('Untranslated'), 'Untranslated');
    assert.ok(i18n.missing.has('Untranslated'));
  });

  it('selects plural forms with the catalog rule and formats numbers', () => {
    const i18n = new Translator(locale, catalog);
    assert.equal(i18n.tn('{count} file', '{count} files', 0), '0 fichier');
    assert.equal(i18n.tn('{count} file', '{count} files', 2), '2 fichiers');
    assert.equal(i18n.tn('{count} file', '{count} files', 1234), '1 234 fichiers');
  });

  it('records messages, contexts, notes and pages for extraction', () => {
    const recorder = new MessageRecorder();
    const i18n = new Translator(getLocale('en'), null, recorder);
    recorder.currentPage = '/credits/';
    i18n.t('Search', { ctx: 'button', note: 'A button' });
    i18n.tn('{count} file', '{count} files', 3);
    const button = recorder.records.get('button\u0004Search');
    assert.ok(button);
    assert.deepEqual([...button.notes], ['A button']);
    assert.deepEqual([...button.pages], ['/credits/']);
    assert.equal(recorder.records.get('{count} file')?.msgidPlural, '{count} files');
  });

  it('localises language names via CLDR but keeps original English labels', () => {
    assert.equal(new Translator(getLocale('en'), null).languageName('bm', 'Bamanankan'), 'Bamanankan');
    assert.equal(new Translator(locale, catalog).languageName('bm', 'Bamanankan'), 'bambara');
    assert.equal(new Translator(locale, catalog).languageName('xx-unknown', 'Gungu'), 'Gungu');
  });
});
