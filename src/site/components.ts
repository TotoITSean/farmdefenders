/**
 * Small reusable page fragments.
 */
import { html, type HtmlValue, type SafeHtml } from '../lib/html';
import { imagePaths, type GalleryImage } from '../content/gallery';
import type { PageContext } from './context';

/**
 * The original theme's page title bar: a slate box above the content box.
 * On the home page the bar is empty, as on the original, and the heading is
 * kept for screen readers only.
 */
export function pageTitle(title: string, options: { visuallyHidden?: boolean } = {}): SafeHtml {
  return html`<div class="box box--title">
    <h1 class="box__title${options.visuallyHidden ? ' visually-hidden' : ''}">${title}</h1>
  </div>`;
}

/** The original theme's content box. */
export function contentBox(inner: SafeHtml, className = ''): SafeHtml {
  return html`<div class="${['box', 'box--content', className].filter(Boolean).join(' ')}">${inner}</div>`;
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
  return html`<a class="${['lightbox-link', className].filter(Boolean).join(' ')}" href="${ctx.url(paths.fallback)}" data-lightbox="${group}" data-full="${ctx.url(paths.large)}" data-caption="${caption}" data-width="${image.width}" data-height="${image.height}">${inner}</a>`;
}

export function externalLink(ctx: PageContext, href: string, label: HtmlValue, className = ''): SafeHtml {
  return html`<a href="${href}" class="${className}" rel="noopener">${label}<span class="visually-hidden"> ${ctx.i18n.t('(external site)')}</span></a>`;
}
