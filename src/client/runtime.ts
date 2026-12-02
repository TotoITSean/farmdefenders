/**
 * Page runtime data (embedded by the build as JSON) and client-side i18n.
 */
import type { ClientI18nData, ClientMessageKey } from '../i18n/client-messages';
import { interpolate } from '../lib/message-format';
import { parsePluralForms, type PluralRule } from '../lib/plural';

export interface Runtime extends ClientI18nData {
  /** Relative URL of the current locale's home page, e.g. "../". */
  localeRoot: string;
  /** Relative URL of the site root. */
  siteRoot: string;
  page: string;
}

export function readRuntime(): Runtime | null {
  const node = document.getElementById('fd-runtime');
  if (!node?.textContent) return null;
  try {
    return JSON.parse(node.textContent) as Runtime;
  } catch {
    return null;
  }
}

export class ClientI18n {
  private readonly plural: PluralRule;
  private readonly numbers: Intl.NumberFormat;

  constructor(private readonly data: ClientI18nData) {
    this.plural = parsePluralForms(data.pluralForms);
    this.numbers = new Intl.NumberFormat(data.locale);
  }

  get dir(): 'ltr' | 'rtl' {
    return this.data.dir;
  }

  private format(values: Record<string, string | number>): Record<string, string> {
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(values)) out[k] = typeof v === 'number' ? this.numbers.format(v) : v;
    return out;
  }

  t(key: ClientMessageKey, values: Record<string, string | number> = {}): string {
    const message = this.data.messages[key];
    const text = Array.isArray(message) ? (message[0] ?? '') : (message ?? key);
    return interpolate(text, this.format(values));
  }

  tn(key: ClientMessageKey, count: number, values: Record<string, string | number> = {}): string {
    const message = this.data.messages[key];
    const forms = Array.isArray(message) ? message : [message ?? key];
    const text = forms[this.plural.select(count)] ?? forms[forms.length - 1] ?? key;
    return interpolate(text, this.format({ count, ...values }));
  }
}

export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
