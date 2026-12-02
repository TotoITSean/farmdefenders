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
import { pageHeader } from '../components';
import { bind } from '../layout';

export function renderCredits(ctx: PageContext): PageOutput {
  const { t } = bind(ctx);
  const i18n = ctx.i18n;
  const title = t('Credits');
  const lede = t('The people and organizations who made Farm Defenders.');
  const search: SearchDoc[] = [];

  const role = (item: CreditRole): SafeHtml => {
    const roleTitle = t(item.title);
    search.push({ t: roleTitle, p: title, u: `#${item.slug}`, x: item.people.join(' · ') });
    return html`<li class="credit${item.highlight ? ' credit--highlight' : ''}" id="${item.slug}">
      <h2 class="credit__role">${roleTitle}</h2>
      <ul class="credit__people" role="list">${item.people.map((person) => html`<li><bdi>${person}</bdi></li>`)}</ul>
    </li>`;
  };

  const translatorsTitle = t('Translators (Language)', {
    note: 'Heading of the list of translators; each name is followed by the languages they translated into.',
  });
  const translators = TRANSLATORS.map((person) => {
    const names = person.languages.map((label) => i18n.languageName(LANGUAGES[label], label));
    const languages = i18n.list(names);
    search.push({ t: person.name, p: title, u: '#translators', x: `${translatorsTitle} ${languages} ${person.languages.join(' ')}` });
    return html`<li class="translator"><span class="translator__name"><bdi>${person.name}</bdi></span> <span class="translator__langs">${i18n.listHtml(names)}</span></li>`;
  });

  const body = html`${pageHeader(title, lede)}
  <div class="container section credits">
    <ul class="credits__grid" role="list">${ROLES_BEFORE_TRANSLATORS.map(role)}</ul>
    <section class="section translators" id="translators" aria-labelledby="translators-title">
      <h2 id="translators-title" class="section-title">${translatorsTitle}</h2>
      <ul class="translators__list" role="list">${translators}</ul>
    </section>
    <ul class="credits__grid" role="list">${ROLES_AFTER_TRANSLATORS.map(role)}</ul>
  </div>`;

  return { title, description: lede, body, search };
}
