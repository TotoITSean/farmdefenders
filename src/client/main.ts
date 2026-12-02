/**
 * Browser entry point (bundled by esbuild into dist/assets/main-<hash>.js).
 * Every feature is a progressive enhancement: the pages work without it.
 */
import { initCarousels } from './carousel';
import { handleNotFound, redirectPageId } from './legacy';
import { initLightbox } from './lightbox';
import { initLanguageMenu, initMenu } from './navigation';
import { ClientI18n, readRuntime } from './runtime';
import { initSearch } from './search';
import { initVideos } from './videos';

function start(): void {
  const runtime = readRuntime();
  if (!runtime) return;
  const i18n = new ClientI18n(runtime);

  if (runtime.page === 'notFound') handleNotFound();
  if (runtime.page === 'home') redirectPageId(runtime.siteRoot);

  initMenu();
  initLanguageMenu();
  initCarousels(i18n);
  initLightbox(i18n);
  initVideos();
  if (runtime.page === 'search') initSearch(runtime, i18n);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
else start();
