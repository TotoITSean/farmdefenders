import { html } from '../../lib/html';
import { LOCALES, localePrefix, type Locale } from '../../i18n/locales';
import type { Translator } from '../../i18n/translator';
import type { PageContext, PageOutput } from '../context';
import { icon } from '../icons';
import { bind, jsonScript } from '../layout';

export interface NotFoundStrings {
  lang: string;
  dir: 'ltr' | 'rtl';
  prefix: string;
  title: string;
  message: string;
  home: string;
  search: string;
}

export function notFoundStrings(locale: Locale, i18n: Translator): NotFoundStrings {
  return {
    lang: locale.tag,
    dir: locale.dir,
    prefix: localePrefix(locale),
    title: i18n.t('Page not found'),
    message: i18n.t('Sorry, we could not find that page. It may have moved when the website was redesigned.'),
    home: i18n.t('Go to the home page'),
    search: i18n.t('Search the site'),
  };
}

/**
 * GitHub Pages serves 404.html for every unknown URL, at that URL. The page
 * is rendered for the site root and uses <base href> so its relative links
 * keep working. Its script redirects old WordPress URLs and shows the
 * message in the language of the requested URL.
 */
export function renderNotFound(ctx: PageContext, all: Map<string, Translator>): PageOutput {
  const { t } = bind(ctx);
  const strings: Record<string, NotFoundStrings> = {};
  for (const locale of LOCALES) {
    const i18n = all.get(locale.code);
    if (i18n) strings[locale.code] = notFoundStrings(locale, i18n);
  }
  const own = strings[ctx.locale.code]!;
  const body = html`<div class="container section not-found" data-not-found>
    <p class="not-found__code" aria-hidden="true">404</p>
    <h1 class="not-found__title" data-nf="title">${own.title}</h1>
    <p class="not-found__message" data-nf="message">${own.message}</p>
    <div class="not-found__actions">
      <a class="btn btn--primary" href="${ctx.routeUrl('home')}" data-nf="home" data-nf-href="">${icon('home')}<span>${own.home}</span></a>
      <a class="btn btn--ghost" href="${ctx.routeUrl('search')}" data-nf="search" data-nf-href="search/">${icon('search')}<span>${own.search}</span></a>
    </div>
    <script type="application/json" id="fd-not-found">${jsonScript(strings)}</script>
  </div>`;
  return { title: t('Page not found'), description: own.message, body, search: [] };
}
