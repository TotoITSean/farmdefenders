/**
 * Document shell shared by every page: <head>, header (navigation, search,
 * language menu), footer.
 */
import { html, raw, type SafeHtml } from '../lib/html';
import { LOCALES } from '../i18n/locales';
import type { ClientI18nData } from '../i18n/client-messages';
import { LINKS } from '../content/links';
import { routePath, type PageContext, type PageOutput, type RouteId } from './context';
import { icon, logoMark } from './icons';

export const SITE_NAME = 'Farm Defenders';

/** Serialises data for an inline <script type="application/json|ld+json">. */
export function jsonScript(data: unknown): SafeHtml {
  return raw(JSON.stringify(data).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029'));
}

export function aboutBlurb(ctx: PageContext): string {
  return ctx.i18n.t(
    'Farm Defenders is a 3D farm simulation game spanning the entire continent of Africa. Create farms in every environment, from the lush tropics to the barren deserts. Grow your crops and become wealthy all while preventing disease, pests, and maximizing yield using real-life African farming techniques. The simulation is realistic to the details of the local soil type, weather, and natural challenges.',
    { note: 'Short description of the game (home page introduction, footer and search engines).' },
  );
}

interface NavItem {
  id?: RouteId;
  href?: string;
  label: string;
}

function navItems(ctx: PageContext): NavItem[] {
  const { t } = bind(ctx);
  return [
    { id: 'play', label: t('Play Beta', { note: 'Main menu item linking to the download page.' }) },
    { id: 'pics', label: t('Pics', { note: 'Main menu item and title of the screenshots page.' }) },
    { id: 'videos', label: t('Videos') },
    { href: LINKS.farmFacts, label: t('Farm Facts', { note: 'Main menu item linking to the totoGEO farming database.' }) },
    { id: 'help', label: t('Help Real Farmers') },
    { id: 'credits', label: t('Credits') },
  ];
}

/** Binds translator methods so templates can destructure them. */
export function bind(ctx: PageContext) {
  const i18n = ctx.i18n;
  return {
    t: i18n.t.bind(i18n),
    tn: i18n.tn.bind(i18n),
    rich: i18n.rich.bind(i18n),
  };
}

/** Left-to-right isolate for names, product names, versions and URLs inside translated text. */
export function ltr(text: string): SafeHtml {
  return html`<bdi dir="ltr">${text}</bdi>`;
}

function languageMenu(ctx: PageContext): SafeHtml {
  const { t } = bind(ctx);
  const current = ctx.locale;
  const items = LOCALES.map((locale) => {
    const isCurrent = locale.code === current.code;
    const target = ctx.route.id === 'notFound' ? 'home' : ctx.route.id;
    return html`<li><a href="${ctx.routeUrl(target, { locale })}" lang="${locale.tag}" hreflang="${locale.tag}" dir="${locale.dir}"${raw(isCurrent ? ' aria-current="true"' : '')}>${locale.name}</a></li>`;
  });
  return html`<details class="lang-menu">
      <summary class="lang-menu__toggle">
        ${icon('globe')}
        <span class="visually-hidden">${t('Language:', { note: 'Prefix read by screen readers before the current language name in the language menu button.' })}</span>
        <span class="lang-menu__current">${current.name}</span>
        ${icon('chevronDown', 'lang-menu__chevron')}
      </summary>
      <ul class="lang-menu__list" role="list">${items}</ul>
    </details>`;
}

/** Search box in the header (omitted on the search page, which has its own). */
function headerSearch(ctx: PageContext): SafeHtml {
  const { t } = bind(ctx);
  return html`<form class="header-search" role="search" action="${ctx.routeUrl('search')}" method="get">
            <label class="visually-hidden" for="header-search-input">${t('Search the site')}</label>
            <input id="header-search-input" class="header-search__input" type="search" name="q" placeholder="${t('Search…')}" autocomplete="off" enterkeyhint="search">
            <button type="submit" class="icon-button header-search__submit">${icon('search')}<span class="visually-hidden">${t('Search', { ctx: 'button' })}</span></button>
          </form>`;
}

function header(ctx: PageContext): SafeHtml {
  const { t } = bind(ctx);
  const links = navItems(ctx).map((item) => {
    if (item.href) {
      return html`<li><a href="${item.href}" class="nav-link" rel="noopener">${item.label}${icon('external', 'icon-sm')}<span class="visually-hidden"> ${t('(external site)', { note: 'Screen-reader hint after links that leave the site.' })}</span></a></li>`;
    }
    const current = item.id === ctx.route.id;
    return html`<li><a href="${ctx.routeUrl(item.id!)}" class="nav-link"${raw(current ? ' aria-current="page"' : '')}>${item.label}</a></li>`;
  });
  return html`<header class="site-header">
    <div class="container site-header__bar">
      <a class="brand" href="${ctx.routeUrl('home')}"${raw(ctx.route.id === 'home' ? ' aria-current="page"' : '')}>
        ${logoMark()}<span class="brand__name">${SITE_NAME}</span>
      </a>
      <button type="button" class="menu-toggle" aria-expanded="false" aria-controls="site-menu" hidden>
        ${icon('menu', 'menu-toggle__open')}${icon('close', 'menu-toggle__close')}
        <span class="menu-toggle__label">${t('Menu')}</span>
      </button>
      <div class="site-menu" id="site-menu">
        <nav class="main-nav" aria-label="${t('Main', { note: 'Accessible name of the main navigation landmark.' })}">
          <ul role="list">${links}</ul>
        </nav>
        <div class="site-menu__tools">
          ${ctx.route.id === 'search' ? '' : headerSearch(ctx)}
          ${languageMenu(ctx)}
        </div>
      </div>
    </div>
  </header>`;
}

function footer(ctx: PageContext): SafeHtml {
  const { t } = bind(ctx);
  const explore = navItems(ctx)
    .filter((item) => item.id)
    .map((item) => html`<li><a href="${ctx.routeUrl(item.id!)}">${item.label}</a></li>`);
  const related = [
    { href: LINKS.totogeoApp, label: t('totoGEO app (beta)') },
    { href: LINKS.theoryOfChange, label: t('Theory of Change') },
    { href: LINKS.partnering, label: t('Partnering') },
    { href: LINKS.contactUs, label: t('Contact Us') },
  ].map(
    (link) =>
      html`<li><a href="${link.href}" rel="noopener">${link.label}<span class="visually-hidden"> ${t('(external site)')}</span></a></li>`,
  );
  return html`<footer class="site-footer">
    <div class="container site-footer__grid">
      <div class="site-footer__about">
        <h2 class="site-footer__title">${t('About the game')}</h2>
        <p>${aboutBlurb(ctx)}</p>
      </div>
      <nav aria-labelledby="footer-explore-title">
        <h2 id="footer-explore-title" class="site-footer__title">${t('Explore')}</h2>
        <ul role="list" class="site-footer__links">
          <li><a href="${ctx.routeUrl('home')}">${t('Home')}</a></li>
          ${explore}
          <li><a href="${ctx.routeUrl('search')}">${t('Search', { ctx: 'page title' })}</a></li>
        </ul>
      </nav>
      <nav aria-labelledby="footer-related-title">
        <h2 id="footer-related-title" class="site-footer__title">${t('Related sites')}</h2>
        <ul role="list" class="site-footer__links">${related}</ul>
      </nav>
    </div>
    <div class="container site-footer__bottom">
      <p>${t('© Copyright 2012 – Farm Defenders', { note: 'Copyright line in the footer.' })}</p>
    </div>
  </footer>`;
}

function head(ctx: PageContext, page: PageOutput): SafeHtml {
  const { t } = bind(ctx);
  const isHome = ctx.route.id === 'home';
  const title = isHome
    ? `${SITE_NAME} – ${t('3D farm simulation game set in Africa', { note: 'Tagline used in the browser tab title of the home page.' })}`
    : t('{page} – {site}', { values: { page: page.title, site: SITE_NAME }, note: 'Browser tab title: page name and site name.' });
  const isNotFound = ctx.route.id === 'notFound';
  const canonical = ctx.site.absolute(ctx.path);
  const alternates = isNotFound ? [] : LOCALES.map(
    (locale) => html`<link rel="alternate" hreflang="${locale.tag}" href="${ctx.site.absolute(routePath(ctx.route, locale))}">`,
  );
  const ogAlternates = LOCALES.filter((l) => l.code !== ctx.locale.code).map(
    (l) => html`<meta property="og:locale:alternate" content="${l.ogLocale}">`,
  );
  const ogImage = ctx.site.absolute('images/og-image.jpg');
  return html`<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  ${isNotFound ? html`<base href="${ctx.site.basePath}">` : ''}
  <title>${title}</title>
  <meta name="description" content="${page.description}">
  ${ctx.route.noindex ? html`<meta name="robots" content="noindex">` : ''}
  ${isNotFound ? '' : html`<link rel="canonical" href="${canonical}">
  ${alternates}
  <link rel="alternate" hreflang="x-default" href="${ctx.site.absolute(routePath(ctx.route, LOCALES[0]!))}">`}
  <meta property="og:site_name" content="${SITE_NAME}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${isHome ? SITE_NAME : page.title}">
  <meta property="og:description" content="${page.description}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${ogImage}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${t('Farm Defenders Africa title screen')}">
  <meta property="og:locale" content="${ctx.locale.ogLocale}">
  ${ogAlternates}
  <meta name="twitter:card" content="summary_large_image">
  <meta name="theme-color" content="#143d22">
  <meta name="color-scheme" content="light dark">
  <link rel="icon" href="${ctx.url('favicon.svg')}" type="image/svg+xml">
  <link rel="icon" href="${ctx.url('favicon.ico')}" sizes="32x32">
  <link rel="apple-touch-icon" href="${ctx.url('apple-touch-icon.png')}">
  <link rel="stylesheet" href="${ctx.url(ctx.assets.css)}">
  <script>document.documentElement.className = document.documentElement.className.replace('no-js', 'js');</script>
  <script type="module" src="${ctx.url(ctx.assets.js)}"></script>
</head>`;
}

export function renderDocument(ctx: PageContext, page: PageOutput, clientData: ClientI18nData): string {
  const { t } = bind(ctx);
  const runtime = {
    ...clientData,
    localeRoot: ctx.url(routePath({ id: 'home', slug: '' }, ctx.locale)),
    siteRoot: ctx.url(''),
    page: ctx.route.id,
  };
  const doc = html`<!doctype html>
<html lang="${ctx.locale.tag}" dir="${ctx.locale.dir}" class="no-js" data-page="${ctx.route.id}">
${head(ctx, page)}
<body>
  <a class="skip-link" href="#main">${t('Skip to main content')}</a>
  ${header(ctx)}
  <main id="main" tabindex="-1">
    ${page.body}
  </main>
  ${footer(ctx)}
  <script type="application/json" id="fd-runtime">${jsonScript(runtime)}</script>
</body>
</html>
`;
  return doc.value;
}
