/**
 * Renders every page of every locale into an in-memory list of files.
 * Used by `npm run build` (which writes them to dist/) and by
 * `npm run i18n:extract` (which only records the messages).
 */
import { escapeHtml } from '../lib/html';
import type { SearchIndex } from '../lib/search';
import { loadCatalog } from '../i18n/catalog';
import { CLIENT_MESSAGES, type ClientI18nData } from '../i18n/client-messages';
import { LOCALES, SOURCE_LOCALE, localePrefix, type Locale } from '../i18n/locales';
import { MessageRecorder, Translator } from '../i18n/translator';
import {
  NOT_FOUND_ROUTE,
  ROUTES,
  createContext,
  createSiteConfig,
  routePath,
  type AssetManifest,
  type PageContext,
  type PageOutput,
  type RouteId,
} from './context';
import { renderDocument } from './layout';
import { renderCredits } from './pages/credits';
import { renderHelp } from './pages/help';
import { renderHome } from './pages/home';
import { renderNotFound } from './pages/not-found';
import { renderPics } from './pages/pics';
import { renderPlay } from './pages/play';
import { renderSearch } from './pages/search';
import { renderVideos } from './pages/videos';

const RENDERERS: Record<Exclude<RouteId, 'notFound'>, (ctx: PageContext) => PageOutput> = {
  home: renderHome,
  play: renderPlay,
  pics: renderPics,
  videos: renderVideos,
  help: renderHelp,
  credits: renderCredits,
  search: renderSearch,
};

export interface OutputFile {
  path: string;
  contents: string;
}

export interface RenderOptions {
  siteUrl: string;
  assets: AssetManifest;
  locales?: readonly Locale[];
  /** When set, every message used is recorded (for .pot extraction). */
  recorder?: MessageRecorder;
}

export interface RenderResult {
  files: OutputFile[];
  /** Number of untranslated messages per locale (fallen back to English). */
  missing: Map<string, string[]>;
}

function clientData(i18n: Translator): ClientI18nData {
  const messages: Record<string, string | string[]> = {};
  for (const [key, message] of Object.entries(CLIENT_MESSAGES)) {
    const plural = 'plural' in message ? message.plural : undefined;
    const note = 'note' in message ? message.note : undefined;
    if (plural) {
      i18n.tn(message.msgid, plural, 1, note ? { note } : {});
      messages[key] = i18n.lookup(message.msgid) ?? [message.msgid, plural];
    } else {
      messages[key] = i18n.t(message.msgid, note ? { note } : {});
    }
  }
  return {
    locale: i18n.locale.tag,
    dir: i18n.locale.dir,
    pluralForms: `nplurals=${i18n.plural.nplurals}; plural=${i18n.plural.expression};`,
    messages,
  };
}

function sitemap(siteUrl: string, locales: readonly Locale[]): string {
  const site = createSiteConfig(siteUrl);
  const urls = ROUTES.filter((route) => !route.noindex).flatMap((route) =>
    locales.map((locale) => {
      const alternates = locales
        .map(
          (alt) =>
            `    <xhtml:link rel="alternate" hreflang="${alt.tag}" href="${escapeHtml(site.absolute(routePath(route, alt)))}"/>`,
        )
        .join('\n');
      return `  <url>\n    <loc>${escapeHtml(site.absolute(routePath(route, locale)))}</loc>\n${alternates}\n  </url>`;
    }),
  );
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
</urlset>
`;
}

export function renderSite(options: RenderOptions): RenderResult {
  const locales = options.locales ?? LOCALES;
  const site = createSiteConfig(options.siteUrl);
  const files: OutputFile[] = [];
  const missing = new Map<string, string[]>();
  const translators = new Map<string, Translator>();

  for (const locale of locales) {
    const catalog = locale.code === SOURCE_LOCALE.code ? null : loadCatalog(locale);
    const recorder = locale.code === SOURCE_LOCALE.code ? options.recorder : undefined;
    const i18n = new Translator(locale, catalog, recorder);
    translators.set(locale.code, i18n);
    const index: SearchIndex = { version: 1, locale: locale.tag, docs: [] };

    for (const route of ROUTES) {
      if (recorder) recorder.currentPage = `/${route.slug}`;
      const ctx = createContext(locale, route, i18n, site, options.assets);
      const page = RENDERERS[route.id as Exclude<RouteId, 'notFound'>](ctx);
      if (recorder) recorder.currentPage = '(browser scripts)';
      const data = clientData(i18n);
      if (recorder) recorder.currentPage = '(every page)';
      const document = renderDocument(ctx, page, data);
      files.push({ path: `${ctx.path}index.html`, contents: document });
      index.docs.push(...page.search.map((doc) => ({ ...doc, u: route.slug + doc.u })));
    }
    files.push({ path: `${localePrefix(locale)}search-index.json`, contents: JSON.stringify(index) });
  }

  // 404 page (English shell; message localised in the browser from the URL).
  const source = translators.get(SOURCE_LOCALE.code);
  if (source) {
    if (options.recorder) options.recorder.currentPage = '/404.html';
    const ctx = createContext(SOURCE_LOCALE, NOT_FOUND_ROUTE, source, site, options.assets);
    // The 404 strings of every locale are needed; make sure they are looked up.
    const page = renderNotFound(ctx, translators);
    files.push({ path: '404.html', contents: renderDocument(ctx, page, clientData(source)) });
  }

  for (const [code, i18n] of translators) {
    if (i18n.missing.size) missing.set(code, [...i18n.missing]);
  }

  files.push({ path: 'sitemap.xml', contents: sitemap(options.siteUrl, locales) });
  files.push({
    path: 'robots.txt',
    contents: `User-agent: *\nAllow: /\n\nSitemap: ${site.absolute('sitemap.xml')}\n`,
  });

  return { files, missing };
}
