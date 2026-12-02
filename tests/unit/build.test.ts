/**
 * Renders the whole site in memory and checks structural guarantees on
 * every page of every locale.
 */
import assert from 'node:assert/strict';
import { before, describe, it } from 'node:test';
import { LOCALES } from '../../src/i18n/locales';
import { jsonScript } from '../../src/site/layout';
import { renderSite, type OutputFile } from '../../src/site/build-site';
import type { SearchIndex } from '../../src/lib/search';

let files: OutputFile[] = [];
const pages = () => files.filter((f) => f.path.endsWith('.html'));

before(() => {
  files = renderSite({
    siteUrl: 'https://example.github.io/farmdefenders/',
    assets: { css: 'assets/styles.css', js: 'assets/main.js' },
  }).files;
});

function localeOf(path: string) {
  const first = path.split('/')[0] ?? '';
  return LOCALES.find((l) => l.code === first) ?? LOCALES[0]!;
}

describe('rendered site', () => {
  it('renders every route for every locale, plus 404, sitemap and robots', () => {
    assert.equal(pages().length, LOCALES.length * 7 + 1);
    for (const name of ['404.html', 'sitemap.xml', 'robots.txt']) assert.ok(files.some((f) => f.path === name), name);
  });

  it('sets lang and dir on <html> to match the locale', () => {
    for (const page of pages()) {
      const locale = page.path === '404.html' ? LOCALES[0]! : localeOf(page.path);
      const match = /<html lang="([^"]+)" dir="(ltr|rtl)"/.exec(page.contents);
      assert.ok(match, page.path);
      assert.equal(match[1], locale.tag, page.path);
      assert.equal(match[2], locale.dir, page.path);
    }
    assert.ok(files.find((f) => f.path === 'ar/index.html')?.contents.includes('dir="rtl"'));
  });

  it('has exactly one h1, a main landmark and a skip link on every page', () => {
    for (const page of pages()) {
      assert.equal(page.contents.match(/<h1[\s>]/g)?.length, 1, page.path);
      assert.equal(page.contents.match(/<main id="main"/g)?.length, 1, page.path);
      assert.ok(page.contents.includes('href="#main"'), page.path);
    }
  });

  it('gives every image an alt attribute and every iframe a title', () => {
    for (const page of pages()) {
      for (const img of page.contents.match(/<img\b[^>]*>/g) ?? []) assert.match(img, /\salt="/, `${page.path}: ${img}`);
      for (const frame of page.contents.match(/<iframe\b[^>]*>/g) ?? []) assert.match(frame, /\stitle="/, page.path);
    }
  });

  it('uses unique ids on each page', () => {
    for (const page of pages()) {
      const ids = [...page.contents.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
      assert.equal(new Set(ids).size, ids.length, `${page.path}: duplicate id`);
    }
  });

  it('links every page to its translations with hreflang (absolute URLs)', () => {
    for (const page of pages().filter((p) => p.path !== '404.html')) {
      const alternates = page.contents.match(/<link rel="alternate" hreflang="[^"]+" href="https:\/\/example\.github\.io\/farmdefenders\/[^"]*">/g) ?? [];
      assert.equal(alternates.length, LOCALES.length + 1, page.path);
    }
  });

  it('marks the current language and page', () => {
    const page = files.find((f) => f.path === 'fr/credits/index.html')!;
    assert.match(page.contents, /<a href="\.\.\/\.\.\/fr\/credits\/" lang="fr" hreflang="fr" dir="ltr" aria-current="true">/);
    assert.match(page.contents, /<a href="\.\.\/\.\.\/fr\/credits\/" class="nav-link" aria-current="page">/);
  });

  it('uses only relative URLs for internal links so any base path works', () => {
    for (const page of pages()) {
      for (const match of page.contents.matchAll(/<a\s[^>]*href="(\/[^"]*)"/g)) {
        assert.fail(`${page.path} has a root-relative link ${match[1]}`);
      }
    }
  });

  it('serves the 404 page with a base href for the configured base path', () => {
    const page = files.find((f) => f.path === '404.html')!;
    assert.ok(page.contents.includes('<base href="/farmdefenders/">'));
    assert.ok(page.contents.includes('id="fd-not-found"'));
    assert.ok(page.contents.includes('<meta name="robots" content="noindex">'));
  });

  it('writes a non-empty search index per locale whose URLs are relative', () => {
    for (const locale of LOCALES) {
      const prefix = locale.code === 'en' ? '' : `${locale.code}/`;
      const file = files.find((f) => f.path === `${prefix}search-index.json`);
      assert.ok(file, locale.code);
      const index = JSON.parse(file.contents) as SearchIndex;
      assert.equal(index.locale, locale.tag);
      assert.ok(index.docs.length > 150, `${locale.code}: ${index.docs.length} docs`);
      for (const doc of index.docs) {
        assert.ok(doc.t && doc.p, JSON.stringify(doc));
        assert.ok(!doc.u.startsWith('/') && !doc.u.includes('://'), doc.u);
      }
    }
  });

  it('isolates Latin-script names inside right-to-left pages', () => {
    const page = files.find((f) => f.path === 'ar/credits/index.html')!.contents;
    assert.ok(page.includes('<span class="translator__name"><bdi>Komi Kugbenya</bdi></span>'));
    assert.ok(page.includes('<bdi>Watchi</bdi>'), 'English fallback language names are isolated in the Arabic list');
  });

  it('lists every indexable page and language in the sitemap', () => {
    const sitemap = files.find((f) => f.path === 'sitemap.xml')!.contents;
    assert.equal(sitemap.match(/<loc>/g)?.length, LOCALES.length * 6);
    assert.ok(sitemap.includes('<loc>https://example.github.io/farmdefenders/ar/credits/</loc>'));
    assert.ok(!sitemap.includes('/search/'));
  });
});

describe('jsonScript', () => {
  it('cannot break out of a <script> element', () => {
    const out = jsonScript({ text: '</script><script>alert(1)</script>' }).value;
    assert.ok(!out.includes('</script>'));
    assert.deepEqual(JSON.parse(out), { text: '</script><script>alert(1)</script>' });
  });
});
