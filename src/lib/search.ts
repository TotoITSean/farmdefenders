/**
 * Client-side full-text search over a small per-locale index.
 * Shared by the build (types) and the browser (scoring and snippets).
 */
import { normalize, normalizeWithMap, queryTerms } from './text';

export interface SearchDoc {
  /** Title of the result (a section heading, a screenshot caption, a name…). */
  t: string;
  /** Label of the page the result lives on. */
  p: string;
  /** URL relative to the locale root, e.g. "credits/#translators". */
  u: string;
  /** Body text used for matching and snippets. */
  x: string;
}

export interface SearchIndex {
  version: 1;
  locale: string;
  docs: SearchDoc[];
}

interface PreparedDoc {
  doc: SearchDoc;
  order: number;
  title: string;
  page: string;
  body: string;
}

export interface SearchHit {
  doc: SearchDoc;
  score: number;
}

export interface Segment {
  text: string;
  match: boolean;
}

export class SearchEngine {
  private readonly prepared: PreparedDoc[];

  constructor(index: SearchIndex) {
    this.prepared = index.docs.map((doc, order) => ({
      doc,
      order,
      title: normalize(doc.t),
      page: normalize(doc.p),
      body: normalize(doc.x),
    }));
  }

  search(query: string, limit = 50): SearchHit[] {
    const terms = queryTerms(query);
    if (terms.length === 0) return [];
    const hits: Array<SearchHit & { order: number }> = [];
    for (const item of this.prepared) {
      let score = 0;
      let matchedAll = true;
      for (const term of terms) {
        let termScore = 0;
        const inTitle = item.title.indexOf(term);
        if (inTitle !== -1) {
          termScore += 10;
          if (inTitle === 0 || item.title[inTitle - 1] === ' ') termScore += 5;
          if (item.title === term) termScore += 10;
        }
        if (item.page.includes(term)) termScore += 2;
        const inBody = item.body.indexOf(term);
        if (inBody !== -1) {
          termScore += 1;
          if (inBody === 0 || item.body[inBody - 1] === ' ') termScore += 1;
        }
        if (termScore === 0) {
          matchedAll = false;
          break;
        }
        score += termScore;
      }
      if (matchedAll) hits.push({ doc: item.doc, score, order: item.order });
    }
    hits.sort((a, b) => b.score - a.score || a.order - b.order);
    return hits.slice(0, limit).map(({ doc, score }) => ({ doc, score }));
  }
}

/** Splits `text` into plain and matching segments for every occurrence of the query terms. */
export function highlight(text: string, query: string): Segment[] {
  const terms = queryTerms(query);
  if (!terms.length || !text) return [{ text, match: false }];
  const { text: folded, map } = normalizeWithMap(text);
  const ranges: Array<[number, number]> = [];
  for (const term of terms) {
    let from = 0;
    for (;;) {
      const at = folded.indexOf(term, from);
      if (at === -1) break;
      const start = map[at] ?? 0;
      const lastSource = map[at + term.length - 1] ?? start;
      // Extend the end to cover the whole source code point.
      const codePoint = text.codePointAt(lastSource) ?? 0;
      const end = lastSource + (codePoint > 0xffff ? 2 : 1);
      ranges.push([start, end]);
      from = at + term.length;
    }
  }
  if (!ranges.length) return [{ text, match: false }];
  ranges.sort((a, b) => a[0] - b[0]);
  const merged: Array<[number, number]> = [];
  for (const range of ranges) {
    const last = merged[merged.length - 1];
    if (last && range[0] <= last[1]) last[1] = Math.max(last[1], range[1]);
    else merged.push([range[0], range[1]]);
  }
  const segments: Segment[] = [];
  let cursor = 0;
  for (const [start, end] of merged) {
    if (start > cursor) segments.push({ text: text.slice(cursor, start), match: false });
    segments.push({ text: text.slice(start, end), match: true });
    cursor = end;
  }
  if (cursor < text.length) segments.push({ text: text.slice(cursor), match: false });
  return segments;
}

/** Returns a short excerpt of `text` centred on the first match of the query. */
export function excerpt(text: string, query: string, radius = 90): string {
  if (text.length <= radius * 2) return text;
  const terms = queryTerms(query);
  const { text: folded, map } = normalizeWithMap(text);
  let first = -1;
  for (const term of terms) {
    const at = folded.indexOf(term);
    if (at !== -1 && (first === -1 || at < first)) first = at;
  }
  const centre = first === -1 ? 0 : (map[first] ?? 0);
  let start = Math.max(0, centre - radius);
  let end = Math.min(text.length, centre + radius);
  if (start > 0) {
    const space = text.indexOf(' ', start);
    if (space !== -1 && space < centre) start = space + 1;
  }
  if (end < text.length) {
    const space = text.lastIndexOf(' ', end);
    if (space > centre) end = space;
  }
  return (start > 0 ? '… ' : '') + text.slice(start, end).trim() + (end < text.length ? ' …' : '');
}
