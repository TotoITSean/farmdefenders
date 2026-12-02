/**
 * Accessible image viewer built on the native <dialog> element (focus is
 * trapped and restored by the browser; Escape closes it). Links keep working
 * as plain links to the full-size image when JavaScript is unavailable.
 */
import type { ClientI18n } from './runtime';

interface Item {
  link: HTMLAnchorElement;
  src: string;
  caption: string;
  width: number;
  height: number;
}

export function initLightbox(i18n: ClientI18n): void {
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('a[data-lightbox]'));
  if (!links.length || typeof HTMLDialogElement !== 'function') return;

  const dialog = document.createElement('dialog');
  dialog.className = 'lightbox';
  dialog.setAttribute('aria-label', i18n.t('lightboxLabel'));
  dialog.innerHTML = `
    <div class="lightbox__inner">
      <div class="lightbox__toolbar">
        <p class="lightbox__counter" aria-live="polite"></p>
        <button type="button" class="icon-button lightbox__close" data-action="close">
          <svg class="icon" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg>
          <span class="visually-hidden"></span>
        </button>
      </div>
      <figure class="lightbox__figure">
        <img class="lightbox__image" alt="" decoding="async">
        <figcaption class="lightbox__caption"></figcaption>
      </figure>
      <div class="lightbox__nav">
        <button type="button" class="icon-button icon-button--solid" data-action="prev">
          <svg class="icon icon-directional" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M19 12H5M11 6l-6 6l6 6"/></svg>
          <span class="visually-hidden"></span>
        </button>
        <button type="button" class="icon-button icon-button--solid" data-action="next">
          <svg class="icon icon-directional" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 12h14M13 6l6 6l-6 6"/></svg>
          <span class="visually-hidden"></span>
        </button>
      </div>
    </div>`;
  document.body.append(dialog);

  const image = dialog.querySelector<HTMLImageElement>('.lightbox__image')!;
  const caption = dialog.querySelector<HTMLElement>('.lightbox__caption')!;
  const counter = dialog.querySelector<HTMLElement>('.lightbox__counter')!;
  const closeButton = dialog.querySelector<HTMLButtonElement>('[data-action="close"]')!;
  const prevButton = dialog.querySelector<HTMLButtonElement>('[data-action="prev"]')!;
  const nextButton = dialog.querySelector<HTMLButtonElement>('[data-action="next"]')!;
  closeButton.querySelector('span')!.textContent = i18n.t('lightboxClose');
  prevButton.querySelector('span')!.textContent = i18n.t('lightboxPrevious');
  nextButton.querySelector('span')!.textContent = i18n.t('lightboxNext');

  let items: Item[] = [];
  let index = 0;
  let opener: HTMLElement | null = null;

  const show = (i: number) => {
    index = (i + items.length) % items.length;
    const item = items[index]!;
    image.src = item.src;
    image.width = item.width;
    image.height = item.height;
    image.alt = item.caption;
    caption.textContent = item.caption;
    counter.textContent = i18n.t('lightboxCounter', { current: index + 1, total: items.length });
    const single = items.length < 2;
    prevButton.hidden = single;
    nextButton.hidden = single;
  };

  const open = (link: HTMLAnchorElement) => {
    const group = link.dataset.lightbox;
    items = links
      .filter((l) => l.dataset.lightbox === group)
      .map((l) => ({
        link: l,
        src: l.dataset.full ?? l.href,
        caption: l.dataset.caption ?? '',
        width: Number(l.dataset.width) || 800,
        height: Number(l.dataset.height) || 450,
      }));
    opener = link;
    show(items.findIndex((item) => item.link === link));
    dialog.showModal();
    closeButton.focus();
  };

  links.forEach((link) =>
    link.addEventListener('click', (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      event.preventDefault();
      open(link);
    }),
  );

  dialog.addEventListener('click', (event) => {
    const target = event.target as HTMLElement;
    const action = target.closest<HTMLElement>('[data-action]')?.dataset.action;
    if (action === 'close' || target === dialog) dialog.close();
    else if (action === 'prev') show(index - 1);
    else if (action === 'next') show(index + 1);
  });

  dialog.addEventListener('keydown', (event) => {
    const rtl = i18n.dir === 'rtl';
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      show(index + (rtl ? -1 : 1));
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      show(index + (rtl ? 1 : -1));
    }
  });

  dialog.addEventListener('close', () => {
    document.documentElement.classList.remove('lightbox-open');
    // Return focus to the thumbnail of the image that was last shown.
    const target = items[index]?.link ?? opener;
    target?.focus();
    opener = null;
  });
  dialog.addEventListener('toggle', () => {
    document.documentElement.classList.toggle('lightbox-open', dialog.open);
  });
}
