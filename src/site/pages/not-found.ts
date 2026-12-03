import { html } from '../../lib/html';
import { LOCALES, localePrefix, type Locale } from '../../i18n/locales';
import type { Translator } from '../../i18n/translator';
import type { PageContext, PageOutput } from '../context';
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
  const body = html`<div class="not-found" data-not-found>
    <div class="box box--title"><h1 class="box__title" data-nf="title">${own.title}</h1></div>
    <div class="box box--content prose">
      <p data-nf="message">${own.message}</p>
      <ul class="plain-list" role="list">
        <li><a href="${ctx.routeUrl('home')}" data-nf="home" data-nf-href="">${own.home}</a></li>
        <li><a href="${ctx.routeUrl('search')}" data-nf="search" data-nf-href="search/">${own.search}</a></li>
      </ul>
    </div>
    <script type="application/json" id="fd-not-found">${jsonScript(strings)}</script>
  </div>`;
  return { title: t('Page not found'), description: own.message, body, search: [] };
}
