/**
 * Search page: loads the per-locale index and renders results as you type.
 * The query is kept in the URL (?q=) so results can be bookmarked and the
 * header search form (a plain GET form) works everywhere.
 */
import { SearchEngine, excerpt, highlight, type SearchIndex } from '../lib/search';
import type { ClientI18n, Runtime } from './runtime';

function highlighted(text: string, query: string): DocumentFragment {
  const fragment = document.createDocumentFragment();
  for (const segment of highlight(text, query)) {
    if (segment.match) {
      const mark = document.createElement('mark');
      mark.textContent = segment.text;
      fragment.append(mark);
    } else {
      fragment.append(segment.text);
    }
  }
  return fragment;
}

export function initSearch(runtime: Runtime, i18n: ClientI18n): void {
  const form = document.querySelector<HTMLFormElement>('[data-search-form]');
  const input = document.querySelector<HTMLInputElement>('#search-input');
  const status = document.getElementById('search-status');
  const list = document.querySelector<HTMLOListElement>('[data-search-results]');
  if (!form || !input || !status || !list) return;

  const params = new URLSearchParams(window.location.search);
  input.value = params.get('q') ?? '';
  const headerInput = document.querySelector<HTMLInputElement>('#header-search-input');
  if (headerInput) headerInput.value = input.value;

  let engine: SearchEngine | null = null;
  let timer: number | undefined;

  const render = () => {
    const query = input.value.trim();
    list.replaceChildren();
    if (!engine) return;
    if (!query) {
      status.textContent = i18n.t('searchEmpty');
      return;
    }
    const hits = engine.search(query);
    status.textContent = hits.length
      ? i18n.tn('searchResults', hits.length, { query })
      : i18n.t('searchNoResults', { query });
    for (const hit of hits) {
      const item = document.createElement('li');
      item.className = 'search-result';
      const link = document.createElement('a');
      link.className = 'search-result__link';
      link.href = runtime.localeRoot + hit.doc.u;
      link.append(highlighted(hit.doc.t, query));
      const heading = document.createElement('h2');
      heading.className = 'search-result__title';
      heading.append(link);
      const page = document.createElement('p');
      page.className = 'search-result__page';
      page.textContent = hit.doc.p;
      item.append(heading, page);
      if (hit.doc.x) {
        const text = document.createElement('p');
        text.className = 'search-result__excerpt';
        text.append(highlighted(excerpt(hit.doc.x, query), query));
        item.append(text);
      }
      list.append(item);
    }
  };

  const updateUrl = () => {
    const url = new URL(window.location.href);
    const query = input.value.trim();
    if (query) url.searchParams.set('q', query);
    else url.searchParams.delete('q');
    window.history.replaceState(null, '', url);
  };

  input.addEventListener('input', () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      render();
      updateUrl();
    }, 150);
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    window.clearTimeout(timer);
    render();
    updateUrl();
    list.querySelector<HTMLAnchorElement>('a')?.focus();
  });

  status.textContent = i18n.t('searchLoading');
  fetch(`${runtime.localeRoot}search-index.json`)
    .then((response) => {
      if (!response.ok) throw new Error(String(response.status));
      return response.json() as Promise<SearchIndex>;
    })
    .then((index) => {
      engine = new SearchEngine(index);
      render();
    })
    .catch(() => {
      status.textContent = i18n.t('searchError');
    });

  if (!input.value) input.focus();
}
