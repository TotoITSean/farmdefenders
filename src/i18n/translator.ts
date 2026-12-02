/**
 * Build-time translator. Every user-visible string in the templates goes
 * through one of these methods; that is also how `npm run i18n:extract`
 * discovers the strings (it renders the site with a recording translator).
 */
import { SafeHtml, escapeHtml, html } from '../lib/html';
import { interpolate, tokenizeMessage } from '../lib/message-format';
import { parsePluralForms, type PluralRule } from '../lib/plural';
import { entryKey, type Catalog } from './catalog';
import type { Locale } from './locales';

export interface MessageOptions {
  /** msgctxt: disambiguates identical English strings with different meanings. */
  ctx?: string;
  /** Note for translators, written to the .pot as an extracted comment (#.). */
  note?: string;
  values?: Record<string, string | number>;
}

export interface RichOptions extends Omit<MessageOptions, 'values'> {
  values?: Record<string, string | number | SafeHtml>;
  tags?: Record<string, (inner: SafeHtml) => SafeHtml>;
}

export interface MessageRecord {
  msgctxt?: string;
  msgid: string;
  msgidPlural?: string;
  notes: Set<string>;
  pages: Set<string>;
}

/** Collects every message used while rendering (for .pot generation). */
export class MessageRecorder {
  readonly records = new Map<string, MessageRecord>();
  currentPage = '';

  record(msgid: string, opts: { ctx?: string; note?: string; plural?: string }): void {
    const key = entryKey(msgid, opts.ctx);
    let record = this.records.get(key);
    if (!record) {
      record = { msgid, notes: new Set(), pages: new Set() };
      if (opts.ctx) record.msgctxt = opts.ctx;
      if (opts.plural) record.msgidPlural = opts.plural;
      this.records.set(key, record);
    }
    if (opts.note) record.notes.add(opts.note);
    if (this.currentPage) record.pages.add(this.currentPage);
  }
}

export class Translator {
  /** Keys of messages that fell back to English. */
  readonly missing = new Set<string>();
  readonly plural: PluralRule;
  private readonly numberFormat: Intl.NumberFormat;
  private readonly languageNames: Intl.DisplayNames;

  constructor(
    readonly locale: Locale,
    private readonly catalog: Catalog | null,
    private readonly recorder?: MessageRecorder,
  ) {
    this.plural = catalog?.plural ?? parsePluralForms(locale.pluralForms);
    this.numberFormat = new Intl.NumberFormat(locale.tag);
    this.languageNames = new Intl.DisplayNames([locale.tag], { type: 'language', fallback: 'none' });
  }

  get isSource(): boolean {
    return this.catalog === null;
  }

  /** Raw translated msgstr forms, or null when the message is untranslated. */
  lookup(msgid: string, ctx?: string): string[] | null {
    if (!this.catalog) return null;
    const forms = this.catalog.entries.get(entryKey(msgid, ctx));
    if (!forms) {
      this.missing.add(entryKey(msgid, ctx));
      return null;
    }
    return forms;
  }

  private formatValues(values: Record<string, string | number> = {}): Record<string, string> {
    const out: Record<string, string> = {};
    for (const [name, value] of Object.entries(values)) {
      out[name] = typeof value === 'number' ? this.numberFormat.format(value) : value;
    }
    return out;
  }

  /** Translates a plain-text message. */
  t(msgid: string, opts: MessageOptions = {}): string {
    this.recorder?.record(msgid, opts);
    const forms = this.lookup(msgid, opts.ctx);
    return interpolate(forms?.[0] ?? msgid, this.formatValues(opts.values));
  }

  /** Translates a message with plural forms; `{count}` is available as a value. */
  tn(singular: string, plural: string, count: number, opts: MessageOptions = {}): string {
    this.recorder?.record(singular, { ...opts, plural });
    const forms = this.lookup(singular, opts.ctx);
    const message = forms
      ? (forms[this.plural.select(count)] ?? forms[0] ?? singular)
      : count === 1
        ? singular
        : plural;
    return interpolate(message, this.formatValues({ count, ...opts.values }));
  }

  /** Translates a message containing <tags> and {placeholders}, returning safe HTML. */
  rich(msgid: string, opts: RichOptions = {}): SafeHtml {
    this.recorder?.record(msgid, opts);
    const forms = this.lookup(msgid, opts.ctx);
    return renderRich(forms?.[0] ?? msgid, opts, (n) => this.numberFormat.format(n));
  }

  number(value: number, options?: Intl.NumberFormatOptions): string {
    return options ? new Intl.NumberFormat(this.locale.tag, options).format(value) : this.numberFormat.format(value);
  }

  date(isoDate: string, style: 'long' | 'medium' = 'long'): string {
    const [y, m, d] = isoDate.split('-').map(Number);
    const date = new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1));
    return new Intl.DateTimeFormat(this.locale.tag, { dateStyle: style, timeZone: 'UTC' }).format(date);
  }

  /**
   * Localised name of a language, using CLDR data. Falls back to the given
   * English label when CLDR has no name (or for the source locale, where the
   * original wording is kept).
   */
  languageName(code: string | undefined, englishLabel: string): string {
    if (this.isSource || !code) return englishLabel;
    try {
      return this.languageNames.of(code) ?? englishLabel;
    } catch {
      return englishLabel;
    }
  }

  /** Joins items with the locale's list conventions ("a, b and c"). */
  list(items: string[], type: Intl.ListFormatType = 'conjunction'): string {
    return new Intl.ListFormat(this.locale.tag, { style: 'long', type }).format(items);
  }

  /**
   * Like list(), but each item is wrapped in <bdi> so items in another script
   * (e.g. an English fallback name inside an Arabic list) keep their order.
   */
  listHtml(items: string[], type: Intl.ListFormatType = 'conjunction'): SafeHtml {
    const parts = new Intl.ListFormat(this.locale.tag, { style: 'long', type }).formatToParts(items);
    return html`${parts.map((part) => (part.type === 'element' ? html`<bdi>${part.value}</bdi>` : part.value))}`;
  }
}

/** Renders a message with <tags> and {placeholders} into escaped HTML. */
export function renderRich(message: string, opts: RichOptions, formatNumber: (n: number) => string): SafeHtml {
  type Frame = { name: string | null; parts: string[] };
  const stack: Frame[] = [{ name: null, parts: [] }];
  const top = (): Frame => stack[stack.length - 1]!;
  for (const token of tokenizeMessage(message)) {
    switch (token.type) {
      case 'text':
        top().parts.push(escapeHtml(token.value));
        break;
      case 'var': {
        const value = opts.values?.[token.name];
        if (value === undefined) top().parts.push(escapeHtml(`{${token.name}}`));
        else if (value instanceof SafeHtml) top().parts.push(value.value);
        else top().parts.push(escapeHtml(typeof value === 'number' ? formatNumber(value) : value));
        break;
      }
      case 'open':
        stack.push({ name: token.name, parts: [] });
        break;
      case 'close': {
        if (stack.length > 1 && top().name === token.name) {
          const frame = stack.pop()!;
          const inner = new SafeHtml(frame.parts.join(''));
          const handler = opts.tags?.[token.name];
          top().parts.push(handler ? handler(inner).value : inner.value);
        }
        break;
      }
    }
  }
  // Unclosed tags: keep their content as plain text.
  while (stack.length > 1) {
    const frame = stack.pop()!;
    top().parts.push(frame.parts.join(''));
  }
  return html`${new SafeHtml(top().parts.join(''))}`;
}
