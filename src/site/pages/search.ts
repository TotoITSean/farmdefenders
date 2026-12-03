import { html } from '../../lib/html';
import type { PageContext, PageOutput } from '../context';
import { contentBox, pageTitle } from '../components';
import { icon } from '../icons';
import { bind } from '../layout';

export function renderSearch(ctx: PageContext): PageOutput {
  const { t } = bind(ctx);
  const title = t('Search', { ctx: 'page title' });
  const description = t('Search the Farm Defenders website.');
  const body = html`${pageTitle(title)}
  ${contentBox(html`<form class="site-search site-search--page" role="search" action="./" method="get" data-search-form>
      <label for="search-input" class="site-search__label">${t('Search the site')}</label>
      <span class="site-search__field">${icon('search', 'site-search__icon')}<input id="search-input" class="site-search__input" type="search" name="q" autocomplete="off" enterkeyhint="search" aria-describedby="search-status"></span>
      <button type="submit" class="site-search__button">${t('Search', { ctx: 'button' })}</button>
    </form>
    <p id="search-status" class="search-status" role="status" aria-live="polite" aria-atomic="true">
      <noscript>${t('Search needs JavaScript. You can also browse the pages from the menu.')}</noscript>
    </p>
    <ol class="search-results" role="list" data-search-results></ol>`)}`;
  return { title, description, body, search: [] };
}
