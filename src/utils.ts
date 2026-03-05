/**
 * String utility helpers for the Markcraft parser.
 * Handles HTML escaping, character scanning, and text normalization.
 */

// ─── HTML Escaping ───────────────────────────────────────────────

const HTML_ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

const HTML_ESCAPE_REGEX = /[&<>"']/g;

/**
 * Escapes special HTML characters in a string.
 * Converts &, <, >, ", ' to their HTML entity equivalents.
 */
export function escapeHtml(text: string): string {
  return text.replace(HTML_ESCAPE_REGEX, (char) => HTML_ESCAPE_MAP[char] || char);
}

// ─── Named HTML Entities ─────────────────────────────────────────

const NAMED_ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&apos;': "'",
  '&nbsp;': '\u00A0',
  '&copy;': '©',
  '&reg;': '®',
  '&trade;': '™',
  '&mdash;': '—',
  '&ndash;': '–',
  '&laquo;': '«',
  '&raquo;': '»',
  '&bull;': '•',
  '&hellip;': '…',
};

/**
 * Decodes a named HTML entity to its character equivalent.
 * Returns null if the entity is not recognized.
 */
export function decodeHtmlEntity(entity: string): string | null {
  const lower = entity.toLowerCase();
  if (NAMED_ENTITIES[lower]) {
    return NAMED_ENTITIES[lower];
  }

  // Numeric entities: &#123; or &#x1A;
  const decimalMatch = entity.match(/^&#(\d+);$/);
  if (decimalMatch) {
    const code = parseInt(decimalMatch[1], 10);
    if (code > 0 && code <= 0x10FFFF) {
      return String.fromCodePoint(code);
    }
  }

  const hexMatch = entity.match(/^&#[xX]([0-9a-fA-F]+);$/);
  if (hexMatch) {
    const code = parseInt(hexMatch[1], 16);
    if (code > 0 && code <= 0x10FFFF) {
      return String.fromCodePoint(code);
    }
  }

  return null;
}

// ─── String Scanning ─────────────────────────────────────────────

/**
 * Checks if a character at the given position is escaped by a backslash.
 * Handles chains of backslashes (\\\\* is not escaped, \\\\\\* is escaped).
 */
export function isEscaped(text: string, pos: number): boolean {
  let backslashCount = 0;
  let i = pos - 1;
  while (i >= 0 && text[i] === '\\') {
    backslashCount++;
    i--;
  }
  return backslashCount % 2 !== 0;
}

/**
 * Finds the next unescaped occurrence of a character in a string.
 * Returns -1 if not found.
 */
export function findUnescaped(text: string, char: string, startPos: number = 0): number {
  for (let i = startPos; i < text.length; i++) {
    if (text[i] === char && !isEscaped(text, i)) {
      return i;
    }
  }
  return -1;
}

/**
 * Finds the next unescaped occurrence of a multi-character delimiter.
 * Returns -1 if not found.
 */
export function findUnescapedSequence(text: string, seq: string, startPos: number = 0): number {
  let pos = startPos;
  while (pos <= text.length - seq.length) {
    const idx = text.indexOf(seq, pos);
    if (idx === -1) return -1;
    if (!isEscaped(text, idx)) {
      return idx;
    }
    pos = idx + 1;
  }
  return -1;
}

// ─── Text Normalization ──────────────────────────────────────────

/**
 * Normalizes line endings to \n.
 * Handles \r\n (Windows) and \r (old Mac) endings.
 */
export function normalizeLineEndings(text: string): string {
  return text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
}

/**
 * Splits text into lines, preserving empty lines.
 */
export function splitLines(text: string): string[] {
  return normalizeLineEndings(text).split('\n');
}

/**
 * Removes leading and trailing blank lines from an array of lines.
 */
export function trimBlankLines(lines: string[]): string[] {
  let start = 0;
  let end = lines.length - 1;

  while (start <= end && lines[start].trim() === '') {
    start++;
  }
  while (end >= start && lines[end].trim() === '') {
    end--;
  }

  return lines.slice(start, end + 1);
}

/**
 * Counts the number of leading spaces in a string.
 */
export function countLeadingSpaces(text: string): number {
  let count = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === ' ') {
      count++;
    } else if (text[i] === '\t') {
      count += 4;
    } else {
      break;
    }
  }
  return count;
}

/**
 * Removes up to `n` leading spaces from a string.
 */
export function removeLeadingSpaces(text: string, n: number): string {
  let removed = 0;
  let i = 0;
  while (i < text.length && removed < n) {
    if (text[i] === ' ') {
      removed++;
      i++;
    } else if (text[i] === '\t') {
      removed += 4;
      i++;
    } else {
      break;
    }
  }
  return text.slice(i);
}

// ─── Markdown-specific Helpers ───────────────────────────────────

/**
 * Characters that can be escaped in Markdown with a backslash.
 */
export const ESCAPABLE_CHARS = new Set([
  '\\', '`', '*', '_', '{', '}', '[', ']',
  '(', ')', '#', '+', '-', '.', '!', '|', '~',
]);

/**
 * Processes backslash escapes in text, replacing \X with X
 * for escapable characters.
 */
export function processEscapes(text: string): string {
  let result = '';
  let i = 0;
  while (i < text.length) {
    if (text[i] === '\\' && i + 1 < text.length && ESCAPABLE_CHARS.has(text[i + 1])) {
      result += text[i + 1];
      i += 2;
    } else {
      result += text[i];
      i++;
    }
  }
  return result;
}

/**
 * Checks if a line is a blank line (empty or whitespace-only).
 */
export function isBlankLine(line: string): boolean {
  return line.trim() === '';
}

/**
 * Repeats a string n times.
 */
export function repeat(str: string, count: number): string {
  return str.repeat(Math.max(0, count));
}
