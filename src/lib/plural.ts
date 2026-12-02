/**
 * Safe evaluator for gettext `Plural-Forms` headers, e.g.
 *
 *   nplurals=6; plural=(n==0 ? 0 : n==1 ? 1 : n==2 ? 2 : n%100>=3 && n%100<=10 ? 3 : n%100>=11 ? 4 : 5);
 *
 * The expression is parsed with a small recursive-descent parser (no `eval`),
 * so it can run both at build time and in the browser.
 */

export interface PluralRule {
  nplurals: number;
  /** Returns the msgstr index to use for `n`, clamped to [0, nplurals). */
  select(n: number): number;
  /** The original expression, normalised. */
  expression: string;
}

type Node = (n: number) => number;

const TOKEN_RE = /\s*(\d+|n|\|\||&&|==|!=|<=|>=|[-+*/%<>!?:()])/y;

function tokenize(source: string): string[] {
  const tokens: string[] = [];
  TOKEN_RE.lastIndex = 0;
  let index = 0;
  while (index < source.length) {
    if (/^\s*$/.test(source.slice(index))) break;
    TOKEN_RE.lastIndex = index;
    const match = TOKEN_RE.exec(source);
    if (!match || match[1] === undefined) {
      throw new SyntaxError(`Unexpected character in plural expression at ${index}: "${source.slice(index)}"`);
    }
    tokens.push(match[1]);
    index = TOKEN_RE.lastIndex;
  }
  return tokens;
}

const BINARY: Record<string, { prec: number; fn: (a: number, b: number) => number }> = {
  '||': { prec: 1, fn: (a, b) => (a || b ? 1 : 0) },
  '&&': { prec: 2, fn: (a, b) => (a && b ? 1 : 0) },
  '==': { prec: 3, fn: (a, b) => (a === b ? 1 : 0) },
  '!=': { prec: 3, fn: (a, b) => (a !== b ? 1 : 0) },
  '<': { prec: 4, fn: (a, b) => (a < b ? 1 : 0) },
  '<=': { prec: 4, fn: (a, b) => (a <= b ? 1 : 0) },
  '>': { prec: 4, fn: (a, b) => (a > b ? 1 : 0) },
  '>=': { prec: 4, fn: (a, b) => (a >= b ? 1 : 0) },
  '+': { prec: 5, fn: (a, b) => a + b },
  '-': { prec: 5, fn: (a, b) => a - b },
  '*': { prec: 6, fn: (a, b) => a * b },
  '/': { prec: 6, fn: (a, b) => (b === 0 ? 0 : Math.trunc(a / b)) },
  '%': { prec: 6, fn: (a, b) => (b === 0 ? 0 : a % b) },
};

class Parser {
  private pos = 0;
  constructor(private readonly tokens: string[]) {}

  parse(): Node {
    const node = this.ternary();
    if (this.pos !== this.tokens.length) {
      throw new SyntaxError(`Unexpected token "${this.tokens[this.pos]}" in plural expression`);
    }
    return node;
  }

  private peek(): string | undefined {
    return this.tokens[this.pos];
  }

  private expect(token: string): void {
    if (this.tokens[this.pos] !== token) {
      throw new SyntaxError(`Expected "${token}" but found "${this.tokens[this.pos] ?? 'end of input'}"`);
    }
    this.pos++;
  }

  private ternary(): Node {
    const condition = this.binary(1);
    if (this.peek() !== '?') return condition;
    this.pos++;
    const whenTrue = this.ternary();
    this.expect(':');
    const whenFalse = this.ternary();
    return (n) => (condition(n) ? whenTrue(n) : whenFalse(n));
  }

  private binary(minPrec: number): Node {
    let left = this.unary();
    for (;;) {
      const op = this.peek();
      const info = op !== undefined ? BINARY[op] : undefined;
      if (!info || info.prec < minPrec) return left;
      this.pos++;
      const right = this.binary(info.prec + 1);
      const l = left;
      left = (n) => info.fn(l(n), right(n));
    }
  }

  private unary(): Node {
    const token = this.peek();
    if (token === '!') {
      this.pos++;
      const operand = this.unary();
      return (n) => (operand(n) ? 0 : 1);
    }
    if (token === '-') {
      this.pos++;
      const operand = this.unary();
      return (n) => -operand(n);
    }
    return this.primary();
  }

  private primary(): Node {
    const token = this.tokens[this.pos++];
    if (token === undefined) throw new SyntaxError('Unexpected end of plural expression');
    if (token === 'n') return (n) => n;
    if (/^\d+$/.test(token)) {
      const value = Number(token);
      return () => value;
    }
    if (token === '(') {
      const inner = this.ternary();
      this.expect(')');
      return inner;
    }
    throw new SyntaxError(`Unexpected token "${token}" in plural expression`);
  }
}

/** Parses a full `Plural-Forms` header value. Throws on malformed input. */
export function parsePluralForms(header: string): PluralRule {
  const npluralsMatch = /nplurals\s*=\s*(\d+)/.exec(header);
  const pluralMatch = /plural\s*=\s*([^;]+);?\s*$/.exec(header.replace(/\s+$/, ''));
  if (!npluralsMatch?.[1] || !pluralMatch?.[1]) {
    throw new SyntaxError(`Malformed Plural-Forms header: "${header}"`);
  }
  const nplurals = Number(npluralsMatch[1]);
  if (!Number.isInteger(nplurals) || nplurals < 1 || nplurals > 6) {
    throw new RangeError(`nplurals must be between 1 and 6, got ${nplurals}`);
  }
  const expression = pluralMatch[1].trim();
  const node = new Parser(tokenize(expression)).parse();
  return {
    nplurals,
    expression,
    select(n: number): number {
      const index = node(Math.abs(Math.trunc(n)));
      return Math.min(Math.max(0, index), nplurals - 1);
    },
  };
}
