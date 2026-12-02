/**
 * npm run screenshots — full-page screenshots of every page (mobile and
 * desktop) for visual review. Serves dist/ (run `npm run build` first) and
 * writes PNG files to screenshots/ (git-ignored).
 *
 *   npm run screenshots -- --locales=en,ar --pages=home,credits --widths=360,1280
 */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { LOCALES, localePrefix } from '../src/i18n/locales';
import { ROUTES } from '../src/site/context';
import { DIST, ROOT } from './lib/build';
import { serve } from './lib/server';

function arg(name: string): string[] | undefined {
  const value = process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1];
  return value ? value.split(',').filter(Boolean) : undefined;
}

const locales = arg('locales') ?? LOCALES.map((l) => l.code);
const pages = arg('pages') ?? ROUTES.map((r) => r.id);
const widths = (arg('widths') ?? ['360', '1280']).map(Number);
const scheme = (arg('scheme')?.[0] ?? 'light') as 'light' | 'dark';
const outDir = join(ROOT, 'screenshots');
mkdirSync(outDir, { recursive: true });

const port = 8123;
const server = await serve({ root: DIST, port });
const browser = await chromium.launch();
try {
  for (const width of widths) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: scheme });
    const page = await context.newPage();
    for (const code of locales) {
      const locale = LOCALES.find((l) => l.code === code);
      if (!locale) continue;
      for (const id of pages) {
        const route = ROUTES.find((r) => r.id === id);
        if (!route) continue;
        await page.goto(`http://localhost:${port}/${localePrefix(locale)}${route.slug}`, { waitUntil: 'networkidle' });
        const file = join(outDir, `${code}-${id}-${width}${scheme === 'dark' ? '-dark' : ''}.png`);
        await page.screenshot({ path: file, fullPage: true });
        console.log(file);
      }
    }
    await context.close();
  }
} finally {
  await browser.close();
  server.close();
}
