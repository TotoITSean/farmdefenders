import { html } from '../../lib/html';
import type { PageContext, PageOutput } from '../context';
import { pageHeader } from '../components';
import { icon } from '../icons';
import { bind } from '../layout';

export function renderSearch(ctx: PageContext): PageOutput {
  const { t } = bind(ctx);
  const title = t('Search', { ctx: 'page title' });
  const description = t('Search the Farm Defenders website.');
  const body = html`${pageHeader(title)}
  <div class="container section search-page">
    <form class="search-form" role="search" action="./" method="get" data-search-form>
      <label for="search-input" class="search-form__label">${t('Search the site')}</label>
      <div class="search-form__field">
        ${icon('search', 'search-form__icon')}
        <input id="search-input" class="search-form__input" type="search" name="q" autocomplete="off" enterkeyhint="search" aria-describedby="search-status">
        <button type="submit" class="btn btn--primary">${t('Search', { ctx: 'button' })}</button>
      </div>
    </form>
    <p id="search-status" class="search-status" role="status" aria-live="polite" aria-atomic="true">
      <noscript>${t('Search needs JavaScript. You can also browse the pages from the menu.')}</noscript>
    </p>
    <ol class="search-results" role="list" data-search-results></ol>
  </div>`;
  return { title, description, body, search: [] };
}
