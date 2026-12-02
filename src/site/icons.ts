/**
 * Inline SVG icons (decorative: always aria-hidden). Icons whose meaning
 * depends on reading direction get the `icon-directional` class, which the
 * stylesheet mirrors in right-to-left layouts.
 */
import { raw, type SafeHtml } from '../lib/html';

const PATHS = {
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  globe:
    '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18a14 14 0 0 1 0-18z"/>',
  chevronDown: '<path d="M6 9l6 6l6-6"/>',
  arrowNext: '<path d="M5 12h14M13 6l6 6l-6 6"/>',
  arrowPrev: '<path d="M19 12H5M11 6l-6 6l6 6"/>',
  play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/>',
  external: '<path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  download: '<path d="M12 4v11"/><path d="M7 10l5 5l5-5"/><path d="M5 20h14"/>',
  monitor: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16v4"/>',
  laptop: '<rect x="5" y="5" width="14" height="10" rx="1.5"/><path d="M3 19h18"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 20a8 8 0 0 1 16 0"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  tag: '<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9l-9 9z"/><circle cx="8" cy="8" r="1.5"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 17l-5-5l-9 8"/>',
  film: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>',
  radio: '<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M7 8l10-5"/><circle cx="15" cy="14" r="2.5"/><path d="M6 13h4M6 16h4"/>',
  people: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6.5 6.5 0 0 1 3.5 6"/>',
  chip: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
  coins: '<ellipse cx="9" cy="7" rx="6" ry="3"/><path d="M3 7v5c0 1.7 2.7 3 6 3s6-1.3 6-3V7"/><path d="M9 15v2c0 1.7 2.7 3 6 3s6-1.3 6-3v-5c0-1.7-2.7-3-6-3"/>',
  home: '<path d="M3 11l9-7l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  heart: '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>',
  quote: '<path d="M6 17h3l2-4V7H5v6h3zm8 0h3l2-4V7h-6v6h3z" fill="currentColor" stroke="none"/>',
} as const;

export type IconName = keyof typeof PATHS;

const DIRECTIONAL = new Set<IconName>(['arrowNext', 'arrowPrev', 'quote']);

export function icon(name: IconName, extraClass = ''): SafeHtml {
  const classes = ['icon', `icon-${name}`, DIRECTIONAL.has(name) ? 'icon-directional' : '', extraClass]
    .filter(Boolean)
    .join(' ');
  return raw(
    `<svg class="${classes}" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" ` +
      `stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">` +
      `${PATHS[name]}</svg>`,
  );
}

/** The Farm Defenders mark: a shield with a sprout. */
export function logoMark(): SafeHtml {
  return raw(
    '<svg class="logo-mark" viewBox="0 0 48 48" width="40" height="40" aria-hidden="true" focusable="false">' +
      '<path d="M24 3 6 9.5v12.2C6 33.4 13.7 41.6 24 45c10.3-3.4 18-11.6 18-23.3V9.5z" fill="#f3b23a"/>' +
      '<path d="M24 7.2 10 12.3v9.4c0 9.6 6 16.4 14 19.3 8-2.9 14-9.7 14-19.3v-9.4z" fill="#1f6b3a"/>' +
      '<path d="M24 36V22" stroke="#fdf6e3" stroke-width="2.6" stroke-linecap="round"/>' +
      '<path d="M24 24c0-5.5-3.6-8.8-9.5-8.8 0 5.6 3.7 8.8 9.5 8.8z" fill="#9fd36b"/>' +
      '<path d="M24 28.5c0-5.4 3.5-8.6 9.3-8.6 0 5.5-3.6 8.6-9.3 8.6z" fill="#c8ea8e"/>' +
      '<path d="M15 36.5h18" stroke="#7a4a24" stroke-width="3" stroke-linecap="round"/>' +
      '</svg>',
  );
}
