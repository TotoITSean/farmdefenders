import { html, type SafeHtml } from '../../lib/html';
import type { SearchDoc } from '../../lib/search';
import {
  LANGUAGES,
  ROLES_AFTER_TRANSLATORS,
  ROLES_BEFORE_TRANSLATORS,
  TRANSLATORS,
  type CreditRole,
} from '../../content/credits';
import type { PageContext, PageOutput } from '../context';
import { contentBox, pageTitle } from '../components';
import { bind } from '../layout';

export function renderCredits(ctx: PageContext): PageOutput {
  const { t } = bind(ctx);
  const i18n = ctx.i18n;
  const title = t('Credits');
  const description = t('The people and organizations who made Farm Defenders.');
  const search: SearchDoc[] = [];

  // As on the original page: each role as a heading, names in italics.
  const role = (item: CreditRole): SafeHtml => {
    const roleTitle = t(item.title);
    search.push({ t: roleTitle, p: title, u: `#${item.slug}`, x: item.people.join(' · ') });
    return html`<section class="credit${item.highlight ? ' credit--highlight' : ''}" id="${item.slug}" aria-labelledby="${item.slug}-title">
      <h2 id="${item.slug}-title">${roleTitle}</h2>
      <ul class="plain-list credit__people" role="list">${item.people.map((person) => html`<li><bdi>${person}</bdi></li>`)}</ul>
    </section>`;
  };

  const translatorsTitle = t('Translators (Language)', {
    note: 'Heading of the list of translators; each name is followed by the languages they translated into.',
  });
  const translators = TRANSLATORS.map((person) => {
    const names = person.languages.map((label) => i18n.languageName(LANGUAGES[label], label));
    const languages = i18n.list(names);
    search.push({ t: person.name, p: title, u: '#translators', x: `${translatorsTitle} ${languages} ${person.languages.join(' ')}` });
    return html`<li><span class="translator__name"><bdi>${person.name}</bdi></span> <span class="translator__langs">(${i18n.listHtml(names)})</span></li>`;
  });

  const body = html`${pageTitle(title)}
  ${contentBox(html`${ROLES_BEFORE_TRANSLATORS.map(role)}
    <section class="credit" id="translators" aria-labelledby="translators-title">
      <h2 id="translators-title">${translatorsTitle}</h2>
      <ul class="plain-list translators" role="list">${translators}</ul>
    </section>
    ${ROLES_AFTER_TRANSLATORS.map(role)}`, 'prose credits')}`;

  return { title, description, body, search };
}
