/**
 * npm run test:links — checks every internal link, image, script and
 * stylesheet in dist/ (including #fragment targets and search-index URLs).
 *
 *   --external   also check external links (HEAD/GET requests; slower)
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import type { SearchIndex } from '../src/lib/search';
import { DIST } from './lib/build';

const CHECK_EXTERNAL = process.argv.includes('--external');
const ORIGIN = 'http://site.test';

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

function decodeEntities(value: string): string {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

/** Maps a URL on the test origin to a file in dist/, as GitHub Pages would. */
function fileFor(url: URL): string | null {
  const path = decodeURIComponent(url.pathname);
  const candidate = join(DIST, path);
  if (path.endsWith('/')) return existsSync(join(candidate, 'index.html')) ? join(candidate, 'index.html') : null;
  if (existsSync(candidate) && statSync(candidate).isFile()) return candidate;
  return null;
}

const idCache = new Map<string, Set<string>>();
function idsIn(file: string): Set<string> {
  let ids = idCache.get(file);
  if (!ids) {
    ids = new Set([...readFileSync(file, 'utf8').matchAll(/\sid="([^"]+)"/g)].map((m) => decodeEntities(m[1]!)));
    idCache.set(file, ids);
  }
  return ids;
}

const files = walk(DIST);
const htmlFiles = files.filter((f) => f.endsWith('.html'));
const problems: string[] = [];
const external = new Map<string, string>();
let checked = 0;

function check(fromFile: string, pageUrl: URL, raw: string, what: string): void {
  const value = decodeEntities(raw.trim());
  if (!value || value.startsWith('data:') || value.startsWith('mailto:') || value.startsWith('javascript:')) return;
  const url = new URL(value, pageUrl);
  if (url.origin !== ORIGIN) {
    if (url.protocol.startsWith('http')) external.set(url.href.split('#')[0]!, relative(DIST, fromFile));
    return;
  }
  checked++;
  const target = fileFor(url);
  if (!target) {
    problems.push(`${relative(DIST, fromFile)}: broken ${what} → ${value}`);
    return;
  }
  if (url.hash && target.endsWith('.html')) {
    const id = decodeURIComponent(url.hash.slice(1));
    if (id && !idsIn(target).has(id)) problems.push(`${relative(DIST, fromFile)}: missing #${id} in ${relative(DIST, target)} (${value})`);
  }
}

for (const file of htmlFiles) {
  const rel = relative(DIST, file).split('\\').join('/');
  // 404.html is served at arbitrary URLs; it resolves links via <base href>, i.e. from the root.
  const pageUrl = new URL(rel === '404.html' ? '/' : `/${rel.replace(/index\.html$/, '')}`, ORIGIN);
  const html = readFileSync(file, 'utf8');
  for (const match of html.matchAll(/\s(href|src)="([^"]*)"/g)) {
    const tag = html.lastIndexOf('<', match.index);
    const element = html.slice(tag + 1, tag + 10).split(/[\s>]/)[0];
    // Canonical/alternate/og links are absolute production URLs; they are checked by the sitemap test instead.
    if (element === 'link' && /rel="(canonical|alternate)"/.test(html.slice(tag, html.indexOf('>', tag)))) continue;
    if (element === 'base') continue;
    check(file, pageUrl, match[2]!, `${element} ${match[1]}`);
  }
  for (const match of html.matchAll(/\ssrcset="([^"]*)"/g)) {
    for (const candidate of match[1]!.split(',')) check(file, pageUrl, candidate.trim().split(/\s+/)[0] ?? '', 'srcset');
  }
  for (const match of html.matchAll(/\sdata-(?:full|embed)="([^"]*)"/g)) check(file, pageUrl, match[1]!, 'data URL');
}

// Search index URLs are relative to the locale root.
for (const file of files.filter((f) => f.endsWith('search-index.json'))) {
  const rootDir = `/${relative(DIST, file).replace(/search-index\.json$/, '')}`;
  const index = JSON.parse(readFileSync(file, 'utf8')) as SearchIndex;
  for (const doc of index.docs) check(file, new URL(rootDir, ORIGIN), doc.u, 'search result');
}

if (CHECK_EXTERNAL) {
  const results = await Promise.all(
    [...external].map(async ([url, from]) => {
      try {
        let response = await fetch(url, { method: 'HEAD', redirect: 'follow', signal: AbortSignal.timeout(20_000) });
        if (response.status >= 400) response = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(20_000) });
        return response.status >= 400 ? `${from}: external ${url} → HTTP ${response.status}` : null;
      } catch (error) {
        return `${from}: external ${url} → ${(error as Error).message}`;
      }
    }),
  );
  for (const result of results) if (result) problems.push(result);
}

console.log(
  `Checked ${checked} internal references in ${htmlFiles.length} pages` +
    (CHECK_EXTERNAL ? ` and ${external.size} external URLs.` : ` (${external.size} external URLs skipped; use --external).`),
);
if (problems.length) {
  for (const problem of problems) console.error(`✖ ${problem}`);
  console.error(`${problems.length} problem(s).`);
  process.exit(1);
}
console.log('No broken links.');
