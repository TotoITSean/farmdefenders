import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SearchEngine, excerpt, highlight, type SearchIndex } from '../../src/lib/search';
import { normalize, normalizeWithMap, queryTerms } from '../../src/lib/text';

describe('normalize', () => {
  it('folds case and diacritics', () => {
    assert.equal(normalize('Régine FOURCOY'), 'regine fourcoy');
    assert.equal(normalize('Zaï Holes'), 'zai holes');
    assert.equal(normalize('Kęstutis'), 'kestutis');
  });

  it('folds Arabic harakat, hamza forms and tatweel', () => {
    assert.equal(normalize('مُزَارِع'), normalize('مزارع'));
    assert.equal(normalize('أفريقيا'), normalize('افريقيا'));
    assert.equal(normalize('إفريقيا'), normalize('افريقيا'));
    assert.equal(normalize('مـــزارع'), normalize('مزارع'));
  });

  it('keeps a map back to the original string', () => {
    const { text, map } = normalizeWithMap('Café  Olé');
    assert.equal(text, 'cafe ole');
    assert.equal(map.length, text.length);
    assert.equal(map[text.indexOf('ole')], 'Café  Olé'.indexOf('Olé'));
  });

  it('splits queries into unique terms, including Arabic punctuation', () => {
    assert.deepEqual(queryTerms('  Sand, dams; SAND  '), ['sand', 'dams']);
    assert.deepEqual(queryTerms('سدود، رملية'), ['سدود', 'رمليه']);
  });
});

const index: SearchIndex = {
  version: 1,
  locale: 'en',
  docs: [
    { t: 'Sand Dams', p: 'Videos', u: 'gameplay/#sand-dams', x: 'Farm Defenders features elements inspired by these videos.' },
    { t: 'About the game', p: 'Home', u: '#about', x: 'Use man-made dams to irrigate your farm. Sandbox strategy.' },
    { t: 'Régine Fourcoy', p: 'Credits', u: 'credits/#executive-producer', x: 'Executive Producer' },
    { t: 'سدود رملية', p: 'مقاطع فيديو', u: 'ar/gameplay/#sand-dams', x: 'مستوحاة من هذه المقاطع' },
  ],
};

describe('SearchEngine', () => {
  const engine = new SearchEngine(index);

  it('ranks title matches above body matches', () => {
    const hits = engine.search('dams');
    assert.deepEqual(hits.map((h) => h.doc.t), ['Sand Dams', 'About the game']);
  });

  it('requires every term to match', () => {
    assert.deepEqual(engine.search('sand videos').map((h) => h.doc.t), ['Sand Dams']);
    assert.equal(engine.search('sand nothing-like-this').length, 0);
  });

  it('matches without accents and in Arabic', () => {
    assert.equal(engine.search('regine')[0]?.doc.t, 'Régine Fourcoy');
    assert.equal(engine.search('سُدود')[0]?.doc.u, 'ar/gameplay/#sand-dams');
  });

  it('returns nothing for an empty query', () => {
    assert.deepEqual(engine.search('   '), []);
  });
});

describe('highlight & excerpt', () => {
  it('highlights matches in the original text', () => {
    const segments = highlight('Régine Fourcoy', 'regine');
    assert.deepEqual(segments, [
      { text: 'Régine', match: true },
      { text: ' Fourcoy', match: false },
    ]);
  });

  it('merges overlapping matches', () => {
    const marked = highlight('sandbox', 'sand sandbox').filter((s) => s.match).map((s) => s.text);
    assert.deepEqual(marked, ['sandbox']);
  });

  it('builds an excerpt around the first match', () => {
    const text = `${'lorem '.repeat(60)}irrigation towers ${'ipsum '.repeat(60)}`;
    const out = excerpt(text, 'irrigation', 40);
    assert.ok(out.includes('irrigation'));
    assert.ok(out.startsWith('…') && out.endsWith('…'));
    assert.ok(out.length < 120);
  });
});
