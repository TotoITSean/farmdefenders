import { html } from '../../lib/html';
import type { SearchDoc } from '../../lib/search';
import { VIDEOS, videoUrls } from '../../content/videos';
import type { PageContext, PageOutput } from '../context';
import { contentBox, pageTitle } from '../components';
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

  // As on the original page: a single column, each title above its player.
  // The YouTube player only loads when the visitor presses play.
  const items = VIDEOS.map((video) => {
    const videoTitle = t(video.title, video.values ? { values: video.values } : {});
    const urls = videoUrls(video.source);
    search.push({ t: videoTitle, p: title, u: `#${video.slug}`, x: urls ? intro : unavailable });
    const headingId = `${video.slug}-title`;
    const player = urls
      ? html`<a class="video__player" href="${urls.watch}" data-embed="${urls.embed}" data-title="${videoTitle}" rel="noopener">
          <img src="${ctx.url(urls.thumbnail)}" width="480" height="270" alt="" loading="lazy" decoding="async">
          <span class="video__play">${icon('play')}</span>
          <span class="visually-hidden">${t('Play video: {title}', { values: { title: videoTitle } })}</span>
        </a>`
      : html`<div class="video__player video__player--unavailable"><p>${unavailable}</p></div>`;
    return html`<li class="video" id="${video.slug}">
      <h2 id="${headingId}" class="video__title">${videoTitle}</h2>
      <div class="video__frame">${player}</div>
    </li>`;
  });

  const body = html`${pageTitle(title)}
  ${contentBox(html`<p class="videos__intro">${intro}</p>
    <p class="videos__privacy">${privacy}</p>
    <ul class="videos" role="list">${items}</ul>`)}`;

  return { title, description: intro, body, search };
}
