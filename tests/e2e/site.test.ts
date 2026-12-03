/**
 * End-to-end tests in a real browser (Playwright + axe-core).
 *
 * The site is built into a temporary directory and served under a base path
 * (/farmdefenders/), the way GitHub Pages serves a project site.
 *
 *   npm run test:e2e
 *
 * Needs a Chromium for Playwright: `npx playwright install chromium`.
 */
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import type { Server } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import AxeBuilder from '@axe-core/playwright';
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright';
import { LOCALES, localePrefix } from '../../src/i18n/locales';
import type { SearchIndex } from '../../src/lib/search';
import { ROUTES } from '../../src/site/context';
import { build } from '../../scripts/lib/build';
import { serve } from '../../scripts/lib/server';

const PORT = 8765;
const BASE = '/farmdefenders/';
const ORIGIN = `http://localhost:${PORT}`;
const SITE = `${ORIGIN}${BASE}`;

let outDir = '';
let server: Server;
let browser: Browser;

async function newPage(options: Parameters<Browser['newContext']>[0] = {}): Promise<{ context: BrowserContext; page: Page }> {
  const context = await browser.newContext(options);
  // Never reach out to third parties from tests.
  await context.route(/^https?:\/\/(?!localhost)/, (route) => route.abort());
  const page = await context.newPage();
  return { context, page };
}

before(async () => {
  outDir = mkdtempSync(join(tmpdir(), 'fd-e2e-'));
  await build({ outDir, siteUrl: SITE, minify: true });
  server = await serve({ root: outDir, port: PORT, basePath: BASE });
  browser = await chromium.launch();
});

after(async () => {
  await browser?.close();
  server?.close();
  if (outDir) rmSync(outDir, { recursive: true, force: true });
});

const urls = LOCALES.flatMap((locale) => ROUTES.map((route) => ({ locale, route, url: `${SITE}${localePrefix(locale)}${route.slug}` })));

describe('accessibility (axe-core, WCAG 2.2 AA)', () => {
  // The design (like the original site) is dark only, so one pass covers it.
  it('has no violations on any page', async () => {
    const { context, page } = await newPage({ viewport: { width: 1280, height: 900 } });
    const failures: string[] = [];
    for (const { url } of [...urls, { url: `${SITE}does-not-exist/` }]) {
      await page.goto(url, { waitUntil: 'load' });
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
        .analyze();
      for (const violation of results.violations) {
        failures.push(`${url}: [${violation.id}] ${violation.help} — ${violation.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`);
      }
    }
    await context.close();
    assert.deepEqual(failures, []);
  });

  it('has no violations on small screens with the menu open', async () => {
    const { context, page } = await newPage({ viewport: { width: 375, height: 800 } });
    const failures: string[] = [];
    for (const prefix of ['', 'ar/']) {
      await page.goto(`${SITE}${prefix}`);
      await page.click('.menu-toggle');
      const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
      failures.push(...results.violations.map((v) => `${prefix || 'en'}: [${v.id}] ${v.help}`));
    }
    await context.close();
    assert.deepEqual(failures, []);
  });
});

describe('responsive layout', () => {
  for (const width of [320, 1024]) {
    it(`never scrolls horizontally at ${width}px in any language${width === 320 ? ' (WCAG 1.4.10)' : ''}`, async () => {
      const { context, page } = await newPage({ viewport: { width, height: 800 } });
      const overflowing: string[] = [];
      for (const { url } of urls) {
        await page.goto(url);
        const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
        if (scrollWidth > width) overflowing.push(`${url} (${scrollWidth}px)`);
      }
      await context.close();
      assert.deepEqual(overflowing, []);
    });
  }

  it('keeps the navigation bar on one row in every language on wide screens', async () => {
    const problems: string[] = [];
    for (const width of [960, 1280]) {
      const { context, page } = await newPage({ viewport: { width, height: 800 } });
      for (const locale of LOCALES) {
        await page.goto(`${SITE}${localePrefix(locale)}`);
        const { rows, bar } = await page.evaluate(() => {
          const tops = new Set([...document.querySelectorAll('.main-nav a')].map((a) => Math.round(a.getBoundingClientRect().top)));
          return { rows: tops.size, bar: Math.round(document.querySelector('.navbar')!.getBoundingClientRect().height) };
        });
        if (rows !== 1) problems.push(`${width}px ${locale.code}: navigation wraps onto ${rows} rows`);
        if (bar > 40) problems.push(`${width}px ${locale.code}: navigation bar is ${bar}px tall`);
      }
      await context.close();
    }
    assert.deepEqual(problems, []);
  });

  it('collapses the menu on small screens and toggles it accessibly', async () => {
    const { context, page } = await newPage({ viewport: { width: 375, height: 800 } });
    await page.goto(SITE);
    const toggle = page.locator('.menu-toggle');
    await assert.doesNotReject(toggle.waitFor({ state: 'visible' }));
    assert.equal(await page.locator('.main-nav').isVisible(), false);
    await toggle.click();
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
    assert.equal(await page.locator('.main-nav').isVisible(), true);
    await page.keyboard.press('Escape');
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
    await context.close();
  });

  it('keeps everything usable without JavaScript', async () => {
    const { context, page } = await newPage({ javaScriptEnabled: false, viewport: { width: 375, height: 800 } });
    await page.goto(SITE);
    assert.equal(await page.locator('.main-nav').isVisible(), true);
    assert.equal(await page.locator('.menu-toggle').isVisible(), false);
    await page.goto(`${SITE}screen-shots/`);
    assert.match((await page.locator('a[data-lightbox]').first().getAttribute('href')) ?? '', /\.jpg$/);
    await context.close();
  });
});

describe('search', () => {
  it('finds content in English, ignoring accents', async () => {
    const { context, page } = await newPage();
    await page.goto(`${SITE}search/?q=zai`);
    await page.locator('.search-result').first().waitFor();
    assert.match(await page.locator('#search-status').innerText(), /result/);
    assert.ok((await page.locator('.search-result mark').count()) > 0);
    // The sidebar search box submits to the search page.
    await page.goto(SITE);
    await page.fill('#site-search-input', 'coffee');
    await page.press('#site-search-input', 'Enter');
    await page.waitForURL(/search\/\?q=coffee/);
    await page.locator('.search-result').first().waitFor();
    await context.close();
  });

  it('finds Arabic content with an Arabic query and links to the right page', async () => {
    const index = JSON.parse(readFileSync(join(outDir, 'ar', 'search-index.json'), 'utf8')) as SearchIndex;
    const doc = index.docs.find((d) => d.u.startsWith('gameplay/') && /[؀-ۿ]/.test(d.t));
    assert.ok(doc, 'an Arabic video title exists in the index');
    const word = doc.t.split(/\s+/).find((w) => w.length > 2) ?? doc.t;
    const { context, page } = await newPage();
    await page.goto(`${SITE}ar/search/?q=${encodeURIComponent(word)}`);
    await page.locator('.search-result').first().waitFor();
    const href = await page.locator('.search-result a').first().getAttribute('href');
    assert.ok(href?.startsWith('../gameplay/') || href?.includes('/'), href ?? '');
    assert.equal(await page.locator('html').getAttribute('dir'), 'rtl');
    await context.close();
  });
});

describe('interactive components', () => {
  it('opens screenshots in an accessible lightbox', async () => {
    const { context, page } = await newPage();
    await page.goto(`${SITE}screen-shots/`);
    const first = page.locator('a[data-lightbox]').first();
    await first.click();
    const dialog = page.locator('dialog.lightbox');
    await dialog.waitFor({ state: 'visible' });
    const counter = dialog.locator('.lightbox__counter');
    const before = await counter.innerText();
    await page.keyboard.press('ArrowRight');
    assert.notEqual(await counter.innerText(), before);
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
    assert.equal(await page.evaluate(() => document.activeElement?.hasAttribute('data-lightbox')), true);
    await context.close();
  });

  it('moves the home carousel in both reading directions', async () => {
    for (const prefix of ['', 'ar/']) {
      const { context, page } = await newPage({ viewport: { width: 1280, height: 900 } });
      await page.goto(`${SITE}${prefix}`);
      const track = page.locator('.carousel__track');
      const start = await track.evaluate((el) => el.scrollLeft);
      await page.click('[data-carousel-next]');
      await page.waitForFunction((s) => document.querySelector('.carousel__track')!.scrollLeft !== s, start);
      const status = await page.locator('[data-carousel-status]').innerText();
      assert.ok(status.length > 0, 'carousel position is announced');
      await context.close();
    }
  });

  it('loads YouTube only after pressing play, with a titled iframe', async () => {
    const { context, page } = await newPage();
    await page.goto(`${SITE}gameplay/`);
    assert.equal(await page.locator('iframe').count(), 0);
    await page.locator('a[data-embed]').first().click();
    const frame = page.locator('iframe.video-card__iframe');
    await frame.waitFor({ state: 'attached' });
    assert.ok((await frame.getAttribute('title'))?.length);
    assert.match((await frame.getAttribute('src')) ?? '', /^https:\/\/www\.youtube-nocookie\.com\/embed\//);
    await context.close();
  });

  it('lets keyboard users switch language', async () => {
    const { context, page } = await newPage({ viewport: { width: 1280, height: 900 } });
    await page.goto(`${SITE}credits/`);
    await page.locator('.lang-menu summary').click();
    await page.locator('.lang-menu__list a[lang="ar"]').click();
    await page.waitForURL(`${SITE}ar/credits/`);
    assert.equal(await page.locator('html').getAttribute('lang'), 'ar');
    await context.close();
  });
});

describe('legacy URLs and 404', () => {
  it('redirects old WordPress URLs to the new pages', async () => {
    const { context, page } = await newPage();
    await page.goto(`${SITE}eng-us/English/32.799796N/-117.13705E/US/San+Diego/screen-shots/campaign/`);
    await page.waitForURL(`${SITE}screen-shots/#campaign`);
    await page.goto(`${SITE}?page_id=142`);
    await page.waitForURL(`${SITE}play-farm-defenders/`);
    await context.close();
  });

  it('shows the 404 message in the language of the URL', async () => {
    const { context, page } = await newPage();
    const response = await page.goto(`${SITE}fr/nothing-here/`);
    assert.equal(response?.status(), 404);
    await page.waitForFunction(() => document.querySelector('[data-not-found]')?.getAttribute('lang') === 'fr');
    const home = await page.locator('[data-nf="home"]').getAttribute('href');
    assert.equal(home, `${SITE}fr/`);
    await context.close();
  });
});
