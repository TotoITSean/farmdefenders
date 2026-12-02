import { html, toPlainText } from '../../lib/html';
import { LINKS } from '../../content/links';
import type { PageContext, PageOutput } from '../context';
import { pageHeader } from '../components';
import { icon } from '../icons';
import { bind, ltr } from '../layout';

export function renderPlay(ctx: PageContext): PageOutput {
  const { t, rich } = bind(ctx);
  const title = t('Play Farm Defenders');
  const available = t('Farm Defenders is available for beta play on the Windows platform.');
  const heading = t('Download and play Farm Defenders Windows Beta v.998', {
    note: '"v.998" is the version number of the beta.',
  });
  const fileSize = ctx.i18n.number(Math.round(LINKS.windowsInstallerBytes / 1_000_000), {
    style: 'unit',
    unit: 'megabyte',
    unitDisplay: 'short',
  });
  const step1 = rich('Download <link>Farm Defenders Windows Beta v.998</link> setup file', {
    note: 'Installation step 1. Keep the <link>…</link> tags around the name of the file to download.',
    tags: { link: (inner) => html`<a href="${LINKS.windowsInstaller}" download>${inner}</a>` },
  });
  const step2 = t('Run the setup file to install Farm Defenders.');
  const step3 = t(
    'Specify the render quality for the game – Low, Medium, or High based on the quality of your computer hardware, if the game runs slowly, restart it and choose a lower quality',
  );
  const downloadLabel = t('Download for Windows');
  const fileInfo = rich('Setup file ({type}, {size})', {
    values: { type: ltr('.exe'), size: fileSize },
    note: 'Details shown under the download button. {type} is the file type, {size} the file size.',
  });
  const macNote = rich('Mac version: {status}', { values: { status: t('To Be Announced') } });

  const body = html`${pageHeader(title, available)}
  <div class="container section play">
    <div class="play__grid">
      <section class="card play__download" aria-labelledby="download-title">
        <h2 id="download-title" class="play__title">${heading}</h2>
        <ol class="steps" role="list">
          <li class="steps__item">${step1}</li>
          <li class="steps__item">${step2}</li>
          <li class="steps__item">${step3}</li>
        </ol>
        <div class="play__cta">
          <a class="btn btn--primary btn--large" href="${LINKS.windowsInstaller}" download>${icon('download')}<span>${downloadLabel}</span></a>
          <p class="play__file">${fileInfo}</p>
        </div>
      </section>
      <aside class="play__aside">
        <img class="play__shot" src="${ctx.url('images/screens/village-800.jpg')}" srcset="${ctx.url('images/screens/village-480.webp')} 480w, ${ctx.url('images/screens/village-800.webp')} 800w" sizes="(min-width: 60rem) 26rem, 92vw" width="800" height="450" alt="${t('Regroup back at home and improve your village with your proceeds')}" loading="lazy" decoding="async">
        <p class="play__note">${icon('laptop')}<span>${macNote}</span></p>
        <p><a class="text-link" href="${ctx.routeUrl('home', { hash: 'requirements' })}">${t('Check the system requirements')}</a></p>
      </aside>
    </div>
  </div>`;

  return {
    title,
    description: available,
    body,
    search: [
      {
        t: heading,
        p: title,
        u: '#download-title',
        x: [available, toPlainText(step1), step2, step3, toPlainText(macNote)].join(' '),
      },
    ],
  };
}
