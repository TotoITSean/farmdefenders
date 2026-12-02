/**
 * Small reusable page fragments.
 */
import { html, type HtmlValue, type SafeHtml } from '../lib/html';
import { imagePaths, type GalleryImage } from '../content/gallery';
import type { PageContext } from './context';
import { icon } from './icons';

export function pageHeader(title: string, lede?: HtmlValue): SafeHtml {
  return html`<div class="page-header">
    <div class="container">
      <h1 class="page-header__title">${title}</h1>
      ${lede ? html`<p class="page-header__lede">${lede}</p>` : ''}
    </div>
  </div>`;
}

/** Responsive <img> for a gallery image. */
export function galleryImg(
  ctx: PageContext,
  image: GalleryImage,
  alt: string,
  options: { sizes: string; eager?: boolean; className?: string },
): SafeHtml {
  const paths = imagePaths(image);
  const srcset = `${ctx.url(paths.small)} ${image.smallWidth}w, ${ctx.url(paths.large)} ${image.width}w`;
  return html`<img src="${ctx.url(paths.fallback)}" srcset="${srcset}" sizes="${options.sizes}" width="${image.width}" height="${image.height}" alt="${alt}" class="${options.className ?? ''}" ${options.eager ? html`fetchpriority="high"` : html`loading="lazy"`} decoding="async">`;
}

/**
 * A link that opens the full-size image. Without JavaScript it simply
 * navigates to the image; with JavaScript it opens the lightbox dialog.
 */
export function lightboxLink(
  ctx: PageContext,
  image: GalleryImage,
  group: string,
  caption: string,
  inner: SafeHtml,
  className = '',
): SafeHtml {
  const paths = imagePaths(image);
  return html`<a class="${['lightbox-link', className].filter(Boolean).join(' ')}" href="${ctx.url(paths.fallback)}" data-lightbox="${group}" data-full="${ctx.url(paths.large)}" data-caption="${caption}" data-width="${image.width}" data-height="${image.height}">${inner}<span class="lightbox-link__zoom">${icon('image')}</span></a>`;
}

export function externalLink(ctx: PageContext, href: string, label: HtmlValue, className = ''): SafeHtml {
  return html`<a href="${href}" class="${className}" rel="noopener">${label}${icon('external', 'icon-sm')}<span class="visually-hidden"> ${ctx.i18n.t('(external site)')}</span></a>`;
}
