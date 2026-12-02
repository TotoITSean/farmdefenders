/**
 * Text normalisation used by search (both when building the index and in the
 * browser). Folds case and diacritics so that "zai" matches "Zaï",
 * "regine" matches "Régine" and Arabic text matches with or without
 * harakat / hamza variants.
 */

const MARKS = /\p{M}/gu;
const EXTRA_FOLDS: Record<string, string> = {
  'ـ': '', // Arabic tatweel
  'ى': 'ي', // alef maksura → yeh
  'ة': 'ه', // teh marbuta → heh
  'ß': 'ss',
  'ı': 'i',
  'ø': 'o',
  'đ': 'd',
  'ł': 'l',
  'æ': 'ae',
  'œ': 'oe',
  '’': "'",
  '‘': "'",
};

function foldChar(char: string): string {
  const decomposed = char.normalize('NFKD').replace(MARKS, '').toLowerCase();
  let out = '';
  for (const c of decomposed) out += EXTRA_FOLDS[c] ?? c;
  return out;
}

export function normalize(text: string): string {
  let out = '';
  for (const char of text) out += foldChar(char);
  return out.replace(/\s+/g, ' ');
}

export interface NormalizedText {
  /** Normalised text. */
  text: string;
  /** For every UTF-16 unit of `text`, the index of its source unit in the original. */
  map: number[];
}

/** Normalises text while keeping a map back to the original string, for highlighting. */
export function normalizeWithMap(original: string): NormalizedText {
  let text = '';
  const map: number[] = [];
  let index = 0;
  let lastWasSpace = false;
  for (const char of original) {
    const isSpace = /\s/.test(char);
    if (isSpace) {
      if (!lastWasSpace) {
        text += ' ';
        map.push(index);
      }
    } else {
      const folded = foldChar(char);
      for (let i = 0; i < folded.length; i++) map.push(index);
      text += folded;
    }
    lastWasSpace = isSpace;
    index += char.length;
  }
  return { text, map };
}

/** Splits a query into distinct normalised terms. */
export function queryTerms(query: string): string[] {
  const terms = normalize(query)
    .split(/[\s,.;:!?¿¡،؛؟()"“”«»]+/u)
    .map((t) => t.trim())
    .filter(Boolean);
  return [...new Set(terms)];
}
