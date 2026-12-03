/**
 * Home page screenshot slider: a CSS scroll-snap list enhanced with
 * previous/next buttons and a strip of thumbnails (for pointer users; the
 * strip is hidden from assistive technology, which uses the list itself and
 * the buttons). It never moves on its own (WCAG 2.2.2).
 * Works the same in left-to-right and right-to-left layouts because it
 * scrolls slides into view instead of computing pixel offsets.
 */
import { prefersReducedMotion, type ClientI18n } from './runtime';

export function initCarousels(i18n: ClientI18n): void {
  document.querySelectorAll<HTMLElement>('[data-carousel]').forEach((root) => {
    const section = root.closest('section');
    const track = root.querySelector<HTMLElement>('.carousel__track');
    const slides = Array.from(root.querySelectorAll<HTMLElement>('.carousel__slide'));
    const controls = section?.querySelector<HTMLElement>('.carousel__controls');
    const prev = section?.querySelector<HTMLButtonElement>('[data-carousel-prev]');
    const next = section?.querySelector<HTMLButtonElement>('[data-carousel-next]');
    const status = section?.querySelector<HTMLElement>('[data-carousel-status]');
    if (!track || !slides.length || !controls || !prev || !next) return;
    const thumbs = Array.from(section?.querySelectorAll<HTMLButtonElement>('[data-carousel-goto]') ?? []);
    const strip = thumbs[0]?.parentElement ?? null;

    let current = 0;
    const visible = new Set<number>();

    /** Scrolls `child` into view inside `container` only (never the page). */
    const reveal = (container: HTMLElement, child: HTMLElement, behavior: ScrollBehavior) => {
      const box = container.getBoundingClientRect();
      const item = child.getBoundingClientRect();
      if (item.left >= box.left && item.right <= box.right) return;
      const isRtl = getComputedStyle(container).direction === 'rtl';
      const delta = isRtl ? item.right - box.right : item.left - box.left;
      container.scrollBy({ left: delta, behavior });
    };

    const update = (announce: boolean) => {
      const first = visible.size ? Math.min(...visible) : current;
      const last = visible.size ? Math.max(...visible) : current;
      current = first;
      prev.disabled = first <= 0;
      next.disabled = last >= slides.length - 1;
      thumbs.forEach((thumb, index) => thumb.classList.toggle('is-active', index === first));
      const active = thumbs[first];
      if (strip && active) reveal(strip, active, prefersReducedMotion() ? 'auto' : 'smooth');
      if (announce && status) {
        status.textContent = i18n.t('carouselStatus', { current: first + 1, total: slides.length });
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const index = slides.indexOf(entry.target as HTMLElement);
          if (entry.isIntersecting) visible.add(index);
          else visible.delete(index);
        }
        update(false);
      },
      { root: track, threshold: 0.6 },
    );
    slides.forEach((slide) => observer.observe(slide));

    const go = (index: number) => {
      const target = Math.max(0, Math.min(slides.length - 1, index));
      const slide = slides[target];
      if (!slide) return;
      // Scroll the track only (scrollIntoView could also scroll the page).
      const trackRect = track.getBoundingClientRect();
      const slideRect = slide.getBoundingClientRect();
      const isRtl = getComputedStyle(track).direction === 'rtl';
      const delta = isRtl ? slideRect.right - trackRect.right : slideRect.left - trackRect.left;
      track.scrollBy({ left: delta, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      current = target;
      thumbs.forEach((thumb, index) => thumb.classList.toggle('is-active', index === target));
      if (status) status.textContent = i18n.t('carouselStatus', { current: target + 1, total: slides.length });
    };

    prev.addEventListener('click', () => go(current - 1));
    next.addEventListener('click', () => go(current + 1));
    thumbs.forEach((thumb) => thumb.addEventListener('click', () => go(Number(thumb.dataset.carouselGoto))));

    track.addEventListener('keydown', (event) => {
      if (event.target !== track) return;
      const isRtl = getComputedStyle(track).direction === 'rtl';
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        go(current + (isRtl ? -1 : 1));
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        go(current + (isRtl ? 1 : -1));
      } else if (event.key === 'Home') {
        event.preventDefault();
        go(0);
      } else if (event.key === 'End') {
        event.preventDefault();
        go(slides.length - 1);
      }
    });

    controls.hidden = false;
    update(false);
  });
}
