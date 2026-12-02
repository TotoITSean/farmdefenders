/**
 * Click-to-load video embeds: the page only shows a self-hosted thumbnail;
 * the YouTube (privacy-enhanced) player is created when the visitor presses
 * play. Without JavaScript the thumbnail links to the video on YouTube.
 */
export function initVideos(): void {
  document.querySelectorAll<HTMLAnchorElement>('a[data-embed]').forEach((link) => {
    link.addEventListener('click', (event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const iframe = document.createElement('iframe');
      iframe.src = link.dataset.embed ?? '';
      iframe.title = link.dataset.title ?? '';
      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      iframe.allowFullscreen = true;
      iframe.referrerPolicy = 'strict-origin-when-cross-origin';
      iframe.className = 'video-card__iframe';
      link.replaceWith(iframe);
      iframe.focus();
    });
  });
}
