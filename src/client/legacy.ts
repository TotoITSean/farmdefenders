/**
 * Keeps old links working:
 *
 * - The WordPress site used URLs like
 *   /eng-us/English/32.79N/-117.13E/US/San+Diego/screen-shots/campaign/
 *   GitHub Pages answers those with 404.html, whose script maps them to the
 *   new pages (keeping the language when it can be recognised).
 * - Links such as /?page_id=142 land on the home page and are redirected.
 * - On a real 404, the message is shown in the language of the requested URL.
 */
import type { NotFoundStrings } from '../site/pages/not-found';

/** Old three-letter language prefixes → new locale path prefixes. */
const LEGACY_LANGUAGES: Record<string, string> = {
  eng: '',
  fra: 'fr/',
  fre: 'fr/',
  spa: 'es/',
  por: 'pt/',
  swa: 'sw/',
  swh: 'sw/',
  ara: 'ar/',
};

const PAGE_IDS: Record<string, string> = {
  '2': '',
  '33': 'screen-shots/',
  '38': 'gameplay/',
  '55': '',
  '142': 'play-farm-defenders/',
};

const SCREENSHOT_ALIASES: Record<string, string> = { rotation1: 'rotation' };

const PAGES = ['play-farm-defenders', 'screen-shots', 'gameplay', 'help-real-farmers', 'credits'];

/**
 * Maps an old URL path (relative to the site root, no leading slash) to a new
 * one, or returns null. `localeCodes` are the current locale path prefixes
 * (e.g. "fr"), which are kept when present.
 */
export function mapLegacyPath(path: string, localeCodes: readonly string[] = []): string | null {
  const segments = path
    .split('/')
    .filter(Boolean)
    .map((s) => {
      try {
        return decodeURIComponent(s).toLowerCase();
      } catch {
        return s.toLowerCase();
      }
    });
  const first = segments[0] ?? '';
  const langMatch = /^([a-z]{3})-[a-z]{2}$/.exec(first);
  const prefix = langMatch
    ? (LEGACY_LANGUAGES[langMatch[1]!] ?? '')
    : localeCodes.includes(first)
      ? `${first}/`
      : '';
  for (let i = 0; i < segments.length; i++) {
    const segment = segments[i]!;
    if (PAGES.includes(segment)) {
      const child = segments[i + 1];
      if (segment === 'screen-shots' && child) {
        return `${prefix}screen-shots/#${SCREENSHOT_ALIASES[child] ?? child}`;
      }
      return `${prefix}${segment}/`;
    }
    if (segment === 'forum' || segment === 'sample-page') return prefix || '';
  }
  // Old localized home page (/eng-us/English/<lat>/<lon>/...).
  if (langMatch && segments.length > 1) return prefix;
  return null;
}

function basePath(): string {
  return new URL(document.baseURI).pathname;
}

/** On the home page: handle ?page_id=… links from the old site. */
export function redirectPageId(siteRoot: string): void {
  const id = new URLSearchParams(window.location.search).get('page_id');
  if (id === null) return;
  const target = PAGE_IDS[id];
  if (target !== undefined) window.location.replace(new URL(siteRoot + target, window.location.href).href);
}

/** On the 404 page: redirect legacy URLs, otherwise localise the message. */
export function handleNotFound(): void {
  const base = basePath();
  const requested = window.location.pathname.startsWith(base)
    ? window.location.pathname.slice(base.length)
    : window.location.pathname.replace(/^\//, '');

  const data = document.getElementById('fd-not-found')?.textContent;
  const all = data ? (JSON.parse(data) as Record<string, NotFoundStrings>) : {};

  const prefixes = Object.values(all)
    .map((s) => s.prefix.replace(/\/$/, ''))
    .filter(Boolean);
  const target = mapLegacyPath(requested, prefixes);
  // Never redirect to the URL that just failed (avoids redirect loops).
  if (target !== null && target.split('#')[0] !== requested) {
    window.location.replace(new URL(target, document.baseURI).href);
    return;
  }

  const container = document.querySelector<HTMLElement>('[data-not-found]');
  if (!container) return;
  const code = requested.split('/')[0] ?? '';
  const strings = all[code];
  if (!strings || !strings.prefix) return;
  container.lang = strings.lang;
  container.dir = strings.dir;
  container.querySelectorAll<HTMLElement>('[data-nf]').forEach((node) => {
    const key = node.dataset.nf as keyof NotFoundStrings;
    const text = strings[key];
    const span = node.querySelector('span') ?? node;
    if (typeof text === 'string') span.textContent = text;
    if (node instanceof HTMLAnchorElement && node.dataset.nfHref !== undefined) {
      node.href = new URL(strings.prefix + node.dataset.nfHref, document.baseURI).href;
    }
  });
}
