import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { LOCALES } from '../../src/i18n/locales';
import { parsePluralForms } from '../../src/lib/plural';

describe('parsePluralForms', () => {
  it('handles English and French', () => {
    const en = parsePluralForms('nplurals=2; plural=(n != 1);');
    assert.deepEqual([0, 1, 2, 5].map((n) => en.select(n)), [1, 0, 1, 1]);
    const fr = parsePluralForms('nplurals=2; plural=(n > 1);');
    assert.deepEqual([0, 1, 2, 5].map((n) => fr.select(n)), [0, 0, 1, 1]);
  });

  it('handles the six Arabic plural forms', () => {
    const ar = parsePluralForms(LOCALES.find((l) => l.code === 'ar')!.pluralForms);
    assert.equal(ar.nplurals, 6);
    const cases: Array<[number, number]> = [
      [0, 0],
      [1, 1],
      [2, 2],
      [3, 3],
      [10, 3],
      [11, 4],
      [99, 4],
      [100, 5],
      [102, 5],
      [103, 3],
      [111, 4],
      [1000, 5],
    ];
    for (const [n, form] of cases) assert.equal(ar.select(n), form, `n=${n}`);
  });

  it('respects operator precedence and parentheses', () => {
    const rule = parsePluralForms('nplurals=3; plural=n%10==1 && n%100!=11 ? 0 : n%10>=2 && n%10<=4 && (n%100<10 || n%100>=20) ? 1 : 2;');
    assert.deepEqual([1, 2, 5, 11, 21, 22, 25, 112].map((n) => rule.select(n)), [0, 1, 2, 2, 0, 1, 2, 2]);
  });

  it('clamps out-of-range results', () => {
    assert.equal(parsePluralForms('nplurals=2; plural=n;').select(7), 1);
  });

  it('rejects malformed or unsafe expressions', () => {
    assert.throws(() => parsePluralForms('nplurals=2;'));
    assert.throws(() => parsePluralForms('nplurals=2; plural=alert(1);'));
    assert.throws(() => parsePluralForms('nplurals=2; plural=(n != 1;'));
    assert.throws(() => parsePluralForms('nplurals=9; plural=n;'));
  });

  it('parses the rule of every configured locale', () => {
    for (const locale of LOCALES) assert.doesNotThrow(() => parsePluralForms(locale.pluralForms), locale.code);
  });
});
