import { html } from '../../lib/html';
import type { SearchDoc } from '../../lib/search';
import { HELP_CATEGORIES } from '../../content/help';
import type { PageContext, PageOutput } from '../context';
import { externalLink, pageHeader } from '../components';
import { icon, type IconName } from '../icons';
import { bind } from '../layout';

const CATEGORY_ICONS: Record<string, IconName> = {
  'rural-radio': 'radio',
  'community-knowledge-workers': 'people',
  technology: 'chip',
  'micro-finance': 'coins',
  'village-support': 'home',
  other: 'heart',
};

export function renderHelp(ctx: PageContext): PageOutput {
  const { t } = bind(ctx);
  const title = t('Help Real Farmers');
  const lede = t('Organizations that support smallholder farmers in real life.');
  const offline = t('website no longer available', { note: 'Shown next to an organization whose website has closed.' });
  const search: SearchDoc[] = [];

  const cards = HELP_CATEGORIES.map((category) => {
    const categoryTitle = t(category.title);
    search.push({
      t: categoryTitle,
      p: title,
      u: `#${category.slug}`,
      x: category.organisations.map((o) => o.name).join(' '),
    });
    const orgs = category.organisations.map((org) =>
      org.url
        ? html`<li>${externalLink(ctx, org.url, html`<bdi>${org.name}</bdi>`, 'org-link')}</li>`
        : html`<li><span class="org-name"><bdi>${org.name}</bdi></span> <span class="org-status">(${offline})</span></li>`,
    );
    return html`<li class="card help-card" id="${category.slug}">
      <h2 class="help-card__title">${icon(CATEGORY_ICONS[category.slug] ?? 'heart')}${categoryTitle}</h2>
      <ul class="help-card__orgs" role="list">${orgs}</ul>
    </li>`;
  });

  const body = html`${pageHeader(title, lede)}
  <div class="container section">
    <ul class="help-grid" role="list">${cards}</ul>
  </div>`;

  return { title, description: lede, body, search };
}
