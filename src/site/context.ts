/**
 * Routing and per-page rendering context.
 */
import type { SafeHtml } from '../lib/html';
import type { SearchDoc } from '../lib/search';
import { localePrefix, type Locale } from '../i18n/locales';
import type { Translator } from '../i18n/translator';

export type RouteId = 'home' | 'play' | 'pics' | 'videos' | 'help' | 'credits' | 'search' | 'notFound';

export interface Route {
  id: RouteId;
  /** Directory of the page relative to the locale root ("" for home). Matches the old WordPress slugs. */
  slug: string;
  /** Excluded from sitemap and search engines. */
  noindex?: boolean;
}

export const ROUTES: readonly Route[] = [
  { id: 'home', slug: '' },
  { id: 'play', slug: 'play-farm-defenders/' },
  { id: 'pics', slug: 'screen-shots/' },
  { id: 'videos', slug: 'gameplay/' },
  { id: 'help', slug: 'help-real-farmers/' },
  { id: 'credits', slug: 'credits/' },
  { id: 'search', slug: 'search/', noindex: true },
];

/** The 404 page: rendered once, at the site root, and served by GitHub Pages for unknown URLs. */
export const NOT_FOUND_ROUTE: Route = { id: 'notFound', slug: '', noindex: true };

export function getRoute(id: RouteId): Route {
  const route = ROUTES.find((r) => r.id === id);
  if (!route) throw new Error(`Unknown route ${id}`);
  return route;
}

/** Path of a page relative to the site root, e.g. "fr/credits/". */
export function routePath(route: Route, locale: Locale): string {
  return localePrefix(locale) + route.slug;
}

export interface SiteConfig {
  /** Absolute URL of the site root, always ending in "/". */
  baseUrl: string;
  /** Path part of baseUrl, e.g. "/" or "/farmdefenders/". */
  basePath: string;
  absolute(pathFromRoot: string): string;
}

export function createSiteConfig(siteUrl: string): SiteConfig {
  const base = new URL(`${siteUrl.trim().replace(/\/+$/, '')}/`);
  return {
    baseUrl: base.href,
    basePath: base.pathname,
    absolute: (pathFromRoot) => new URL(pathFromRoot, base).href,
  };
}

export interface AssetManifest {
  css: string;
  js: string;
}

export interface PageContext {
  locale: Locale;
  i18n: Translator;
  route: Route;
  site: SiteConfig;
  assets: AssetManifest;
  /** Path of the current page from the site root ("" for the English home page). */
  path: string;
  /** Relative URL from the current page to `pathFromRoot` (a path relative to the site root). */
  url(pathFromRoot: string): string;
  /** Relative URL to a page, optionally in another locale and with a #fragment. */
  routeUrl(id: RouteId, options?: { locale?: Locale; hash?: string }): string;
}

export interface PageOutput {
  /** Used for <title> and the main heading. */
  title: string;
  description: string;
  body: SafeHtml;
  /** Entries for the search index (URLs relative to the locale root). */
  search: SearchDoc[];
}

export function relativeUrl(fromDir: string, pathFromRoot: string): string {
  const depth = fromDir.split('/').filter(Boolean).length;
  return '../'.repeat(depth) + pathFromRoot || './';
}

export function createContext(
  locale: Locale,
  route: Route,
  i18n: Translator,
  site: SiteConfig,
  assets: AssetManifest,
): PageContext {
  const path = routePath(route, locale);
  const url = (pathFromRoot: string) => relativeUrl(path, pathFromRoot);
  return {
    locale,
    i18n,
    route,
    site,
    assets,
    path,
    url,
    routeUrl(id, options = {}) {
      const target = routePath(getRoute(id), options.locale ?? locale);
      const href = url(target);
      return options.hash ? `${href}#${options.hash}` : href;
    },
  };
}

