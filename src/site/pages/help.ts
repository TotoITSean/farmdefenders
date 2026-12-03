import { html } from '../../lib/html';
import type { SearchDoc } from '../../lib/search';
import { HELP_CATEGORIES } from '../../content/help';
import type { PageContext, PageOutput } from '../context';
import { contentBox, externalLink, pageTitle } from '../components';
import { bind } from '../layout';

export function renderHelp(ctx: PageContext): PageOutput {
  const { t } = bind(ctx);
  const title = t('Help Real Farmers');
  const description = t('Organizations that support smallholder farmers in real life.');
  const offline = t('website no longer available', { note: 'Shown next to an organization whose website has closed.' });
  const search: SearchDoc[] = [];

  const sections = HELP_CATEGORIES.map((category) => {
    const categoryTitle = t(category.title);
    search.push({
      t: categoryTitle,
      p: title,
      u: `#${category.slug}`,
      x: category.organisations.map((o) => o.name).join(' '),
    });
    const orgs = category.organisations.map((org) =>
      org.url
        ? html`<li>${externalLink(ctx, org.url, html`<bdi>${org.name}</bdi>`, 'org')}</li>`
        : html`<li><span class="org org--offline"><bdi>${org.name}</bdi></span> <span class="org__status">(${offline})</span></li>`,
    );
    return html`<section class="help" id="${category.slug}" aria-labelledby="${category.slug}-title">
      <h2 id="${category.slug}-title">${categoryTitle}</h2>
      <ul class="plain-list" role="list">${orgs}</ul>
    </section>`;
  });

  const body = html`${pageTitle(title)}
  ${contentBox(html`${sections}`, 'prose')}`;

  return { title, description, body, search };
}
