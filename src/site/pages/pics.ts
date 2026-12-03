import { html, type SafeHtml } from '../../lib/html';
import type { SearchDoc } from '../../lib/search';
import { FOCUS_GROUP, SCREENSHOTS, type GalleryImage } from '../../content/gallery';
import type { PageContext, PageOutput } from '../context';
import { contentBox, galleryImg, lightboxLink, pageTitle } from '../components';
import { bind } from '../layout';

export function renderPics(ctx: PageContext): PageOutput {
  const { t } = bind(ctx);
  const title = t('Pics');
  const description = t('Screenshots from Farm Defenders and photos from our focus group. Select an image to see it in full size.');
  const search: SearchDoc[] = [];

  // As on the original page: one centred column of images, focus group
  // photos first, each image opening the full-size version.
  const figure = (image: GalleryImage): SafeHtml => {
    const caption = t(image.caption);
    const alt = image.alt ? t(image.alt) : caption;
    search.push({ t: caption, p: title, u: `#${image.slug}`, x: alt === caption ? '' : alt });
    const img = galleryImg(ctx, image, alt, { sizes: '(min-width: 22rem) 300px, 92vw' });
    const showCaption = image.showCaption !== false;
    return html`<li>
      <figure class="picture" id="${image.slug}">
        ${lightboxLink(ctx, image, 'gallery', caption, img, 'picture__link')}
        ${showCaption ? html`<figcaption class="picture__caption"${alt === caption ? html` aria-hidden="true"` : ''}>${caption}</figcaption>` : ''}
      </figure>
    </li>`;
  };

  const body = html`${pageTitle(title)}
  ${contentBox(html`<ul class="pictures" role="list">${[...FOCUS_GROUP, ...SCREENSHOTS].map(figure)}</ul>`)}`;

  return { title, description, body, search };
}
