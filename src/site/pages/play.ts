import { html, toPlainText } from '../../lib/html';
import { LINKS } from '../../content/links';
import type { PageContext, PageOutput } from '../context';
import { contentBox, pageTitle } from '../components';
import { bind } from '../layout';

export function renderPlay(ctx: PageContext): PageOutput {
  const { t, rich } = bind(ctx);
  const title = t('Play Farm Defenders');
  const available = t('Farm Defenders is available for beta play on the Windows platform.');
  const heading = t('Download and play Farm Defenders Windows Beta v.998', {
    note: '"v.998" is the version number of the beta.',
  });
  const step1 = rich('Download <link>Farm Defenders Windows Beta v.998</link> setup file', {
    note: 'Installation step 1. Keep the <link>…</link> tags around the name of the file to download.',
    tags: { link: (inner) => html`<a href="${LINKS.windowsInstaller}" download>${inner}</a>` },
  });
  const step2 = t('Run the setup file to install Farm Defenders.');
  const step3 = t(
    'Specify the render quality for the game – Low, Medium, or High based on the quality of your computer hardware, if the game runs slowly, restart it and choose a lower quality',
  );

  const body = html`${pageTitle(title)}
  ${contentBox(html`<section class="prose play" aria-labelledby="download-title">
    <h2 id="download-title" class="headline">${heading}</h2>
    <p>${available}</p>
    <ol class="steps">
      <li>${step1}</li>
      <li>${step2}</li>
      <li>${step3}</li>
    </ol>
  </section>`)}`;

  return {
    title,
    description: available,
    body,
    search: [
      {
        t: heading,
        p: title,
        u: '#download-title',
        x: [available, toPlainText(step1), step2, step3].join(' '),
      },
    ],
  };
}
