/**
 * npm run build — writes the static site to dist/.
 *
 * Environment:
 *   SITE_URL  absolute URL the site is served from (default https://farmdefenders.org/).
 *             Used for canonical/hreflang links, the sitemap and the 404 page.
 *             The GitHub Pages workflow sets it automatically.
 */
import { relative } from 'node:path';
import { ROOT, build } from './lib/build';

const started = performance.now();
const report = await build({ minify: process.argv.includes('--dev') ? false : true });
const ms = Math.round(performance.now() - started);

console.log(`Built ${report.pages} HTML pages for ${report.siteUrl} into ${relative(ROOT, report.outDir)}/ in ${ms} ms.`);

if (report.missing.size) {
  for (const [locale, keys] of report.missing) {
    const message = `${keys.length} untranslated message(s) in locales/${locale}.po — English is shown instead. Run "npm run i18n:check" for details.`;
    console.warn(process.env.GITHUB_ACTIONS ? `::warning file=locales/${locale}.po::${message}` : `⚠ ${message}`);
  }
}
