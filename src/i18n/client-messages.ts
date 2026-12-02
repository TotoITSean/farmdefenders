/**
 * Strings used by browser scripts. They live in the same .po catalogs as the
 * rest of the site; the build embeds the translated values (and the plural
 * rule) as JSON in every page.
 */

export interface ClientMessage {
  msgid: string;
  plural?: string;
  note?: string;
}

export const CLIENT_MESSAGES = {
  searchResults: {
    msgid: '{count} result for “{query}”',
    plural: '{count} results for “{query}”',
    note: 'Search status, announced to screen readers. {count} is a number, {query} the search terms.',
  },
  searchNoResults: {
    msgid: 'No results for “{query}”. Try a different or shorter word.',
    note: 'Search status when nothing matched.',
  },
  searchEmpty: {
    msgid: 'Type a word to search the site, for example a crop, a technique or a name.',
  },
  searchLoading: { msgid: 'Loading search…' },
  searchError: { msgid: 'Search is not available right now. Please try again later.' },
  lightboxLabel: { msgid: 'Image viewer', note: 'Accessible name of the full-screen image viewer dialog.' },
  lightboxCounter: {
    msgid: 'Image {current} of {total}',
    note: 'Position in the image viewer, e.g. "Image 3 of 16".',
  },
  lightboxClose: { msgid: 'Close image viewer' },
  lightboxPrevious: { msgid: 'Previous image' },
  lightboxNext: { msgid: 'Next image' },
  carouselStatus: {
    msgid: 'Screenshot {current} of {total}',
    note: 'Position in the home page carousel, e.g. "Screenshot 2 of 10".',
  },
} as const satisfies Record<string, ClientMessage>;

export type ClientMessageKey = keyof typeof CLIENT_MESSAGES;

/** Shape of the JSON embedded in each page. */
export interface ClientI18nData {
  locale: string;
  dir: 'ltr' | 'rtl';
  pluralForms: string;
  messages: Record<string, string | string[]>;
}
