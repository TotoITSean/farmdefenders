import { html, toPlainText, type SafeHtml } from '../../lib/html';
import type { SearchDoc } from '../../lib/search';
import { featuredScreenshots } from '../../content/gallery';
import { LINKS, SUPPORT_EMAIL_OBFUSCATED } from '../../content/links';
import type { PageContext, PageOutput } from '../context';
import { galleryImg, lightboxLink } from '../components';
import { icon } from '../icons';
import { SITE_NAME, aboutBlurb, bind, jsonScript, ltr } from '../layout';

interface Spec {
  label: string;
  value: string | SafeHtml;
}

function specList(specs: Spec[]): SafeHtml {
  return html`<dl class="spec-list">${specs.map(
    (spec) => html`<div class="spec-list__row"><dt>${spec.label}</dt><dd>${spec.value}</dd></div>`,
  )}</dl>`;
}

export function renderHome(ctx: PageContext): PageOutput {
  const { t, rich } = bind(ctx);
  const i18n = ctx.i18n;
  const blurb = aboutBlurb(ctx);

  // ── Hero ────────────────────────────────────────────────────────────────
  const heroAlt = t('Farm Defenders Africa title screen');
  const hero = html`<section class="hero" aria-labelledby="hero-title">
    <div class="container hero__inner">
      <div class="hero__text">
        <p class="hero__eyebrow">${t('3D farm simulation game set in Africa')}</p>
        <h1 id="hero-title" class="hero__title">${SITE_NAME}</h1>
        <p class="hero__lede">${blurb}</p>
        <div class="hero__actions">
          <a class="btn btn--primary btn--large" href="${ctx.routeUrl('play')}">${icon('download')}<span>${t('Download the Windows beta')}</span></a>
          <a class="btn btn--ghost btn--large" href="${ctx.routeUrl('pics')}">${icon('image')}<span>${t('View all screenshots')}</span></a>
        </div>
      </div>
      <div class="hero__media">
        <img src="${ctx.url('images/screens/title-800.jpg')}" srcset="${ctx.url('images/screens/title-480.webp')} 480w, ${ctx.url('images/screens/title-800.webp')} 800w" sizes="(min-width: 60rem) 34rem, 92vw" width="800" height="450" alt="${heroAlt}" fetchpriority="high" decoding="async">
      </div>
    </div>
  </section>`;

  // ── Carousel ────────────────────────────────────────────────────────────
  const slides = featuredScreenshots();
  const carousel = html`<section class="section carousel-section" aria-labelledby="carousel-title">
    <div class="container">
      <div class="section-head">
        <h2 id="carousel-title" class="section-title">${t('Explore the game')}</h2>
        <div class="carousel__controls" hidden>
          <button type="button" class="icon-button icon-button--outline" data-carousel-prev>${icon('arrowPrev')}<span class="visually-hidden">${t('Previous screenshot')}</span></button>
          <button type="button" class="icon-button icon-button--outline" data-carousel-next>${icon('arrowNext')}<span class="visually-hidden">${t('Next screenshot')}</span></button>
        </div>
      </div>
      <div class="carousel" data-carousel>
        <ul class="carousel__track" role="list" tabindex="0" aria-labelledby="carousel-title">
          ${slides.map((shot) => {
            const caption = t(shot.caption);
            return html`<li class="carousel__slide">
              <figure class="shot">
                ${lightboxLink(ctx, shot, 'home', caption, galleryImg(ctx, shot, caption, { sizes: '(min-width: 72rem) 23rem, (min-width: 48rem) 46vw, 85vw' }), 'shot__link')}
                <figcaption class="shot__caption" aria-hidden="true">${caption}</figcaption>
              </figure>
            </li>`;
          })}
        </ul>
      </div>
      <p class="visually-hidden" data-carousel-status aria-live="polite"></p>
    </div>
  </section>`;

  // ── About + at a glance ─────────────────────────────────────────────────
  const p1 = t(
    'This game was specifically created for people who want to pursue careers in economic development (and people who like challenging strategy simulations). The bottom of the “income pyramid” represents some 1 billion of the world’s poorest persons making a living from subsistence agriculture. If we think of small farms as micro-enterprises, then smallholder farmers are entrepreneurs facing some of the world’s worst business conditions. One key to poverty alleviation is increasing the profitability of small agricultural enterprises. If you want to help the world’s poorest citizens, and you cannot beat this game, you are probably not qualified for the job! Do you want to become qualified? Then beat the game!',
  );
  const p2 = rich(
    'If you think starting a business is hard, try farming in Africa on less than $2 a day! Here is your chance. Start with a simple farm, learn about your soil, improve its health, plant the right crops at the right time, fight off pests and diseases, harvest at the right time, then store and market the crop. Using actual soil, climate, botanical, and ecological data, each farm has been rigorously modeled to reflect real world conditions. With other players, you can also share experience points you earn within the game to create clubs, cooperatives, associations, and trading partners. These cooperative strategies (i.e. to join forces with other players) reduce your costs within the game, but also allow you to sell at higher prices. Please feel free to share your farming insights with other players in our forum, or learn more about farming using our <link>databases</link>.',
    {
      note: 'Keep the <link>…</link> tags around the word that links to the farming databases.',
      tags: { link: (inner) => html`<a href="${LINKS.databases}" rel="noopener">${inner}</a>` },
    },
  );
  const quote = rich(
    'This game was financially supported by INSEAD, the Bill and Melinda Gates Foundation, and ICON Group International, Inc. If you would like a simulation developed for your organization or region, please contact {email}.',
    { note: '{email} is an e-mail address written out in words; it is not translated.', values: { email: ltr(SUPPORT_EMAIL_OBFUSCATED) } },
  );
  const enjoy = t('Enjoy!');

  const genre = t('Strategy, Simulation, Sandbox', { note: 'List of game genres.' });
  const windowsDate = i18n.date('2013-03-31');
  const macDate = t('To Be Announced');
  const mode = t('Single Player');

  const about = html`<div class="container home-grid">
    <section class="prose home-about" aria-labelledby="about-title">
      <h2 id="about-title" class="section-title">${t('About the game')}</h2>
      <p>${p1}</p>
      <p>${p2}</p>
      <blockquote class="callout">${icon('quote', 'callout__icon')}<p>${quote}</p></blockquote>
      <p class="home-about__signoff">${enjoy}</p>
    </section>
    <aside class="card facts" aria-labelledby="facts-title">
      <h2 id="facts-title" class="facts__title">${t('At a glance')}</h2>
      <dl class="facts__list">
        <div class="facts__row"><dt>${icon('tag')}${t('Genre')}</dt><dd>${genre}</dd></div>
        <div class="facts__row"><dt>${icon('calendar')}${t('Beta Release Date (Windows)')}</dt><dd><time datetime="2013-03-31">${windowsDate}</time></dd></div>
        <div class="facts__row"><dt>${icon('calendar')}${t('Beta Release Date (Mac)')}</dt><dd>${macDate}</dd></div>
        <div class="facts__row"><dt>${icon('user')}${t('Game mode')}</dt><dd>${mode}</dd></div>
      </dl>
      <a class="btn btn--primary btn--block" href="${ctx.routeUrl('play')}">${t('Play Africa', { note: 'Call-to-action button that leads to the download page.' })}</a>
      <ul class="facts__links" role="list">
        <li><a href="${ctx.routeUrl('pics')}">${icon('image')}${t('View all screenshots')}</a></li>
        <li><a href="${ctx.routeUrl('videos')}">${icon('film')}${t('View all videos')}</a></li>
      </ul>
    </aside>
  </div>`;

  // ── System requirements ────────────────────────────────────────────────
  const os = t('OS', { note: 'Operating system (label in the system requirements).' });
  const processor = t('Processor');
  const memory = t('Memory');
  const graphics = t('Graphics');
  const gbRam = (amount: number) => t('{amount} GB RAM', { values: { amount } });
  const shader = t('Shader Model 3 with {vram} VRAM', { values: { vram: '512 MB' } });
  const pcSpecs = (ram: number): Spec[] => [
    { label: os, value: ltr('Windows XP SP 2 / Vista / 7') },
    { label: processor, value: ltr('Intel Core2Duo 3 GHz') },
    { label: memory, value: gbRam(ram) },
    { label: graphics, value: shader },
    { label: 'DirectX®', value: ltr('9.0c') },
  ];
  const orBetter = (gpu1: string, gpu2: string) =>
    rich('{gpu1} or {gpu2} or better', { values: { gpu1: ltr(gpu1), gpu2: ltr(gpu2) }, note: 'Graphics cards; {gpu1} and {gpu2} are product names.' });
  const latest = (osName: string) =>
    rich('{os} (Latest Version)', { values: { os: ltr(osName) } });
  const processorOf = (name: string) =>
    rich('{name} processor', { values: { name: ltr(name) }, note: '{name} is a processor brand or model, e.g. "Intel® Core 2 Duo".' });

  const macMinimum: SafeHtml[] = [
    rich('{os1}, or {os2} (Latest Version)', { values: { os1: ltr('Mac® OS X 10.6.8'), os2: ltr('10.7.X') } }),
    processorOf('Intel®'),
    orBetter('NVIDIA® GeForce® 8600M GT', 'ATI Radeon® X1600'),
    html`${t('{amount} GB available HD space', { values: { amount: 12 } })}`,
    html`${gbRam(2)}`,
    html`${t('DVD-ROM drive')}`,
    html`${t('Broadband Internet connection')}`,
    rich('{resolution} minimum display resolution', { values: { resolution: ltr('1024×720') } }),
  ];
  const macRecommended: SafeHtml[] = [
    latest('Mac® OS X 10.7.X'),
    processorOf('Intel® Core 2 Duo'),
    html`${t('{amount} GB system RAM', { values: { amount: 4 } })}`,
    orBetter('NVIDIA® GeForce® 9600M GT', 'ATI Radeon® HD 4670'),
  ];

  const minimum = t('Minimum', { note: 'Heading: minimum system requirements.' });
  const recommended = t('Recommended', { note: 'Heading: recommended system requirements.' });
  const pcTitle = t('PC System Requirements');
  const macTitle = t('Mac Requirements');
  const requirements = html`<section class="section requirements" id="requirements" aria-labelledby="requirements-title">
    <div class="container">
      <h2 id="requirements-title" class="section-title">${t('System requirements')}</h2>
      <div class="requirements__grid">
        <article class="card req-card" aria-labelledby="req-pc-title">
          <h3 id="req-pc-title" class="req-card__title">${icon('monitor')}${pcTitle}</h3>
          <div class="req-card__columns">
            <div><h4 class="req-card__level">${minimum}</h4>${specList(pcSpecs(2))}</div>
            <div><h4 class="req-card__level">${recommended}</h4>${specList(pcSpecs(4))}</div>
          </div>
        </article>
        <article class="card req-card" aria-labelledby="req-mac-title">
          <h3 id="req-mac-title" class="req-card__title">${icon('laptop')}${macTitle}</h3>
          <div class="req-card__columns">
            <div><h4 class="req-card__level">${minimum}</h4><ul class="check-list">${macMinimum.map((item) => html`<li>${item}</li>`)}</ul></div>
            <div><h4 class="req-card__level">${recommended}</h4><ul class="check-list">${macRecommended.map((item) => html`<li>${item}</li>`)}</ul></div>
          </div>
        </article>
      </div>
    </div>
  </section>`;

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'VideoGame',
    name: SITE_NAME,
    url: ctx.site.absolute(ctx.path),
    inLanguage: ctx.locale.tag,
    description: blurb,
    image: ctx.site.absolute('images/og-image.jpg'),
    genre: genre,
    gamePlatform: ['Windows'],
    playMode: 'SinglePlayer',
    datePublished: '2013-03-31',
  };

  const homeLabel = t('Home');
  const plain = (fragment: SafeHtml | string) => toPlainText(fragment);
  const search: SearchDoc[] = [
    { t: SITE_NAME, p: homeLabel, u: '', x: blurb },
    { t: t('About the game'), p: homeLabel, u: '#about-title', x: [p1, plain(p2), plain(quote), enjoy].join(' ') },
    {
      t: t('At a glance'),
      p: homeLabel,
      u: '#facts-title',
      x: [t('Genre'), genre, t('Beta Release Date (Windows)'), windowsDate, t('Beta Release Date (Mac)'), macDate, t('Game mode'), mode].join(' '),
    },
    {
      t: pcTitle,
      p: homeLabel,
      u: '#requirements',
      x: [minimum, ...pcSpecs(2).map((s) => `${s.label} ${plain(s.value)}`), recommended, gbRam(4)].join(' '),
    },
    {
      t: macTitle,
      p: homeLabel,
      u: '#requirements',
      x: [minimum, ...macMinimum.map(plain), recommended, ...macRecommended.map(plain)].join(' '),
    },
  ];

  return {
    title: SITE_NAME,
    description: blurb,
    body: html`${hero}${carousel}${about}${requirements}<script type="application/ld+json">${jsonScript(structuredData)}</script>`,
    search,
  };
}
