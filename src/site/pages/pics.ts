import { html, type SafeHtml } from '../../lib/html';
import type { SearchDoc } from '../../lib/search';
import { FOCUS_GROUP, SCREENSHOTS, type GalleryImage } from '../../content/gallery';
import type { PageContext, PageOutput } from '../context';
import { galleryImg, lightboxLink, pageHeader } from '../components';
import { bind } from '../layout';

export function renderPics(ctx: PageContext): PageOutput {
  const { t } = bind(ctx);
  const title = t('Pics');
  const lede = t('Screenshots from Farm Defenders and photos from our focus group. Select an image to see it in full size.');
  const search: SearchDoc[] = [];

  const figure = (image: GalleryImage, sectionTitle: string): SafeHtml => {
    const caption = t(image.caption);
    const alt = image.alt ? t(image.alt) : caption;
    search.push({ t: caption, p: title, u: `#${image.slug}`, x: `${sectionTitle} ${alt === caption ? '' : alt}`.trim() });
    const img = galleryImg(ctx, image, alt, { sizes: '(min-width: 72rem) 22rem, (min-width: 40rem) 45vw, 92vw' });
    return html`<li class="gallery__item">
      <figure class="shot" id="${image.slug}">
        ${lightboxLink(ctx, image, 'gallery', caption, img, 'shot__link')}
        <figcaption class="shot__caption"${alt === caption ? html` aria-hidden="true"` : ''}>${caption}</figcaption>
      </figure>
    </li>`;
  };

  const screenshotsTitle = t('Screenshots');
  const focusTitle = t('Focus group');
  const screenshots = SCREENSHOTS.map((image) => figure(image, screenshotsTitle));
  const focus = FOCUS_GROUP.map((image) => figure(image, focusTitle));

  const body = html`${pageHeader(title, lede)}
  <div class="container section">
    <section aria-labelledby="screenshots-title">
      <h2 id="screenshots-title" class="section-title">${screenshotsTitle}</h2>
      <ul class="gallery" role="list">${screenshots}</ul>
    </section>
    <section class="section" aria-labelledby="focus-title">
      <h2 id="focus-title" class="section-title">${focusTitle}</h2>
      <ul class="gallery gallery--photos" role="list">${focus}</ul>
    </section>
  </div>`;

  return { title, description: lede, body, search };
}
