// Display-only formatting of stored prompt/response text. Nothing here produces HTML: the result is a list of
// plain strings that React renders as text.

export interface Segment {
  text: string;
  /** True for a block that was recognised as JSON and re-indented. */
  json: boolean;
}

/** Blocks shorter than this stay inline: re-indenting `{"a":1}` only adds noise. */
const MIN_JSON_CHARS = 40;

/** Index of the bracket closing the one at `from`, skipping strings; -1 when unbalanced. */
function closingIndex(text: string, from: number): number {
  const stack: string[] = [];
  let inString = false;
  for (let i = from; i < text.length; i++) {
    const c = text[i];
    if (inString) {
      if (c === '\\') i++;
      else if (c === '"') inString = false;
      else if (c === '\n') return -1;
      continue;
    }
    if (c === '"') inString = true;
    else if (c === '{') stack.push('}');
    else if (c === '[') stack.push(']');
    else if (c === '}' || c === ']') {
      if (stack.pop() !== c) return -1;
      if (stack.length === 0) return i;
    }
  }
  return -1;
}

/**
 * Re-indents valid JSON by changing whitespace only. Parsing and re-serialising would silently round large
 * numbers and drop duplicate keys, and this view must show what was actually sent.
 */
function indentJson(source: string): string {
  let out = '';
  let depth = 0;
  let inString = false;
  const pad = () => `\n${'  '.repeat(depth)}`;
  const nextSignificant = (i: number) => {
    let j = i + 1;
    while (j < source.length && /\s/.test(source[j])) j++;
    return j;
  };
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (inString) {
      out += c;
      if (c === '\\') out += source[++i] ?? '';
      else if (c === '"') inString = false;
      continue;
    }
    if (c === '"') {
      inString = true;
      out += c;
    } else if (c === '{' || c === '[') {
      const j = nextSignificant(i);
      if (source[j] === (c === '{' ? '}' : ']')) {
        out += c + source[j];
        i = j;
      } else {
        depth++;
        out += c + pad();
      }
    } else if (c === '}' || c === ']') {
      depth--;
      out += pad() + c;
    } else if (c === ',') out += c + pad();
    else if (c === ':') out += ': ';
    else if (!/\s/.test(c)) out += c;
  }
  return out;
}

/**
 * Splits `text` into prose and re-indented JSON blocks, wherever they sit: a whole response, inside a prompt,
 * or between PTK_DATA marker lines. Anything that does not parse (truncated, redacted unquoted) stays as is.
 */
export function formatSegments(text: string): Segment[] {
  const segments: Segment[] = [];
  let plainFrom = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] !== '{' && text[i] !== '[') continue;
    const end = closingIndex(text, i);
    if (end < 0 || end - i + 1 < MIN_JSON_CHARS) continue;
    const candidate = text.slice(i, end + 1);
    try {
      JSON.parse(candidate);
    } catch {
      continue;
    }
    let before = text.slice(plainFrom, i);
    if (before && !before.endsWith('\n')) before += '\n';
    if (before) segments.push({ text: before, json: false });
    segments.push({ text: indentJson(candidate), json: true });
    plainFrom = end + 1;
    i = end;
  }
  const rest = text.slice(plainFrom);
  if (rest) segments.push({ text: segments.length > 0 && !rest.startsWith('\n') ? `\n${rest}` : rest, json: false });
  return segments;
}

/** Start offsets of every case-insensitive occurrence of `query` in `text`. */
export function findMatches(text: string, query: string): number[] {
  if (!query) return [];
  // A regex, not toLowerCase(), so offsets stay valid for characters that change length when lowered.
  const pattern = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'giu');
  return Array.from(text.matchAll(pattern), m => m.index);
}
