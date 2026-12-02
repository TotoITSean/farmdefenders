import { html } from '../../lib/html';
import type { SearchDoc } from '../../lib/search';
import { VIDEOS, videoUrls } from '../../content/videos';
import type { PageContext, PageOutput } from '../context';
import { pageHeader } from '../components';
import { icon } from '../icons';
import { bind } from '../layout';

export function renderVideos(ctx: PageContext): PageOutput {
  const { t } = bind(ctx);
  const title = t('Videos');
  const intro = t(
    'Farm Defenders features elements inspired by these videos. Have a look and see how farming and land management progress in Africa!',
  );
  const privacy = t('Videos are hosted on YouTube and only load when you press play.');
  const unavailable = t('This video is no longer available.');
  const search: SearchDoc[] = [];

  const cards = VIDEOS.map((video) => {
    const videoTitle = t(video.title, video.values ? { values: video.values } : {});
    const urls = videoUrls(video.source);
    search.push({ t: videoTitle, p: title, u: `#${video.slug}`, x: urls ? intro : unavailable });
    const headingId = `${video.slug}-title`;
    const player = urls
      ? html`<a class="video-card__player" href="${urls.watch}" data-embed="${urls.embed}" data-title="${videoTitle}" rel="noopener">
          <img src="${ctx.url(urls.thumbnail)}" width="480" height="270" alt="" loading="lazy" decoding="async">
          <span class="video-card__play">${icon('play')}</span>
          <span class="visually-hidden">${t('Play video: {title}', { values: { title: videoTitle } })}</span>
        </a>`
      : html`<div class="video-card__player video-card__player--unavailable"><p>${icon('film')}<span>${unavailable}</span></p></div>`;
    return html`<li class="video-card" id="${video.slug}">
      <article aria-labelledby="${headingId}">
        <div class="video-card__frame">${player}</div>
        <h2 id="${headingId}" class="video-card__title">${videoTitle}</h2>
      </article>
    </li>`;
  });

  const body = html`${pageHeader(title, intro)}
  <div class="container section">
    <p class="notice">${privacy}</p>
    <ul class="video-grid" role="list">${cards}</ul>
  </div>`;

  return { title, description: intro, body, search };
}
