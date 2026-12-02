/**
 * Message syntax used in the .po catalogs:
 *
 *   {name}            placeholder, replaced with a value
 *   <tag>text</tag>   inline markup (e.g. a link); translators keep the tag
 *                     names but may move them and translate the inner text
 *
 * Shared between the build and the browser.
 */

export type MessageToken =
  | { type: 'text'; value: string }
  | { type: 'var'; name: string }
  | { type: 'open'; name: string }
  | { type: 'close'; name: string };

const TOKEN_RE = /\{([A-Za-z][\w]*)\}|<([A-Za-z][\w-]*)>|<\/([A-Za-z][\w-]*)>/g;

export function tokenizeMessage(message: string): MessageToken[] {
  const tokens: MessageToken[] = [];
  let last = 0;
  for (const match of message.matchAll(TOKEN_RE)) {
    const index = match.index ?? 0;
    if (index > last) tokens.push({ type: 'text', value: message.slice(last, index) });
    if (match[1]) tokens.push({ type: 'var', name: match[1] });
    else if (match[2]) tokens.push({ type: 'open', name: match[2] });
    else if (match[3]) tokens.push({ type: 'close', name: match[3] });
    last = index + match[0].length;
  }
  if (last < message.length) tokens.push({ type: 'text', value: message.slice(last) });
  return tokens;
}

/** Replaces {placeholders} in a plain-text message. Unknown placeholders are left untouched. */
export function interpolate(message: string, values: Record<string, string | number> = {}): string {
  return message.replace(/\{([A-Za-z][\w]*)\}/g, (whole, name: string) =>
    Object.prototype.hasOwnProperty.call(values, name) ? String(values[name]) : whole,
  );
}

/** Sorted list of placeholder names (with repetitions removed). */
export function placeholdersOf(message: string): string[] {
  const names = new Set<string>();
  for (const token of tokenizeMessage(message)) if (token.type === 'var') names.add(token.name);
  return [...names].sort();
}

/** Sorted list of tag names, one entry per opening tag. */
export function tagsOf(message: string): string[] {
  return tokenizeMessage(message)
    .filter((t): t is { type: 'open'; name: string } => t.type === 'open')
    .map((t) => t.name)
    .sort();
}

/** Returns an error message if tags are unbalanced, otherwise null. */
export function checkTagBalance(message: string): string | null {
  const stack: string[] = [];
  for (const token of tokenizeMessage(message)) {
    if (token.type === 'open') stack.push(token.name);
    if (token.type === 'close') {
      const open = stack.pop();
      if (open !== token.name) return `closing </${token.name}> does not match <${open ?? 'nothing'}>`;
    }
  }
  return stack.length ? `unclosed <${stack[stack.length - 1]}>` : null;
}
