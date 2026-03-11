/**
 * Block-level tokenizer for Markcraft.
 * Splits raw Markdown input into block-level tokens (headings, paragraphs,
 * code blocks, blockquotes, lists, horizontal rules, tables).
 */

import {
  TokenType,
  BlockToken,
  HeadingToken,
  ParagraphToken,
  CodeBlockToken,
  BlockquoteToken,
  ListToken,
  ListItemToken,
  HorizontalRuleToken,
  TableToken,
} from './types';
import { splitLines, isBlankLine, countLeadingSpaces } from './utils';

/**
 * Tokenizes a Markdown string into an array of block-level tokens.
 */
export function tokenize(input: string): BlockToken[] {
  const lines = splitLines(input);
  const tokens: BlockToken[] = [];
  let i = 0;

  while (i < lines.length) {
    // Skip blank lines between blocks
    if (isBlankLine(lines[i])) {
      i++;
      continue;
    }

    // Try each block pattern in priority order
    let result: TokenizeResult | null;

    result = tryTokenizeHeading(lines, i);
    if (result) {
      tokens.push(result.token);
      i = result.nextLine;
      continue;
    }

    result = tryTokenizeHorizontalRule(lines, i);
    if (result) {
      tokens.push(result.token);
      i = result.nextLine;
      continue;
    }

    result = tryTokenizeCodeBlock(lines, i);
    if (result) {
      tokens.push(result.token);
      i = result.nextLine;
      continue;
    }

    result = tryTokenizeBlockquote(lines, i);
    if (result) {
      tokens.push(result.token);
      i = result.nextLine;
      continue;
    }

    result = tryTokenizeList(lines, i);
    if (result) {
      tokens.push(result.token);
      i = result.nextLine;
      continue;
    }

    result = tryTokenizeTable(lines, i);
    if (result) {
      tokens.push(result.token);
      i = result.nextLine;
      continue;
    }

    // Default: treat as paragraph
    result = tokenizeParagraph(lines, i);
    tokens.push(result.token);
    i = result.nextLine;
  }

  return tokens;
}

// ─── Internal Types ──────────────────────────────────────────────

interface TokenizeResult {
  token: BlockToken;
  nextLine: number;
}

// ─── Heading ─────────────────────────────────────────────────────

const HEADING_REGEX = /^(#{1,6})\s+(.+)$/;

function tryTokenizeHeading(lines: string[], lineIndex: number): TokenizeResult | null {
  const line = lines[lineIndex];
  const match = line.match(HEADING_REGEX);

  if (!match) return null;

  const level = match[1].length;
  const content = match[2].replace(/\s+#+\s*$/, ''); // Remove trailing # markers

  const token: HeadingToken = {
    type: TokenType.Heading,
    raw: line,
    lines: [line],
    level,
    content,
  };

  return { token, nextLine: lineIndex + 1 };
}

// ─── Horizontal Rule ─────────────────────────────────────────────

const HR_REGEX = /^(\*{3,}|-{3,}|_{3,})\s*$/;

function tryTokenizeHorizontalRule(lines: string[], lineIndex: number): TokenizeResult | null {
  const line = lines[lineIndex];

  if (!HR_REGEX.test(line.trim())) return null;

  const token: HorizontalRuleToken = {
    type: TokenType.HorizontalRule,
    raw: line,
    lines: [line],
  };

  return { token, nextLine: lineIndex + 1 };
}

// ─── Fenced Code Block ──────────────────────────────────────────

const CODE_FENCE_OPEN_REGEX = /^(`{3,}|~{3,})(.*)$/;

function tryTokenizeCodeBlock(lines: string[], lineIndex: number): TokenizeResult | null {
  const line = lines[lineIndex].trim();
  const openMatch = line.match(CODE_FENCE_OPEN_REGEX);

  if (!openMatch) return null;

  const fence = openMatch[1];
  const fenceChar = fence[0];
  const fenceLength = fence.length;
  const language = openMatch[2].trim() || null;

  const contentLines: string[] = [];
  const rawLines: string[] = [lines[lineIndex]];
  let j = lineIndex + 1;

  // Find closing fence
  while (j < lines.length) {
    rawLines.push(lines[j]);
    const closingMatch = lines[j].trim().match(new RegExp(`^${fenceChar}{${fenceLength},}\\s*$`));
    if (closingMatch) {
      j++;
      break;
    }
    contentLines.push(lines[j]);
    j++;
  }

  const token: CodeBlockToken = {
    type: TokenType.CodeBlock,
    raw: rawLines.join('\n'),
    lines: rawLines,
    language,
    content: contentLines.join('\n'),
  };

  return { token, nextLine: j };
}

// ─── Blockquote ──────────────────────────────────────────────────

const BLOCKQUOTE_REGEX = /^>\s?(.*)$/;

function tryTokenizeBlockquote(lines: string[], lineIndex: number): TokenizeResult | null {
  const line = lines[lineIndex];

  if (!BLOCKQUOTE_REGEX.test(line)) return null;

  const contentLines: string[] = [];
  const rawLines: string[] = [];
  let j = lineIndex;

  while (j < lines.length) {
    const match = lines[j].match(BLOCKQUOTE_REGEX);
    if (match) {
      contentLines.push(match[1]);
      rawLines.push(lines[j]);
      j++;
    } else if (!isBlankLine(lines[j]) && contentLines.length > 0) {
      // Lazy continuation: non-blank line without > prefix
      contentLines.push(lines[j]);
      rawLines.push(lines[j]);
      j++;
    } else {
      break;
    }
  }

  const token: BlockquoteToken = {
    type: TokenType.Blockquote,
    raw: rawLines.join('\n'),
    lines: rawLines,
    content: contentLines.join('\n'),
  };

  return { token, nextLine: j };
}

// ─── Lists ───────────────────────────────────────────────────────

const UNORDERED_LIST_REGEX = /^(\s*)([-*+])\s+(.*)$/;
const ORDERED_LIST_REGEX = /^(\s*)(\d+)\.\s+(.*)$/;

function tryTokenizeList(lines: string[], lineIndex: number): TokenizeResult | null {
  const line = lines[lineIndex];

  const unorderedMatch = line.match(UNORDERED_LIST_REGEX);
  const orderedMatch = line.match(ORDERED_LIST_REGEX);

  if (!unorderedMatch && !orderedMatch) return null;

  const isOrdered = !!orderedMatch;
  const listRegex = isOrdered ? ORDERED_LIST_REGEX : UNORDERED_LIST_REGEX;

  const items: ListItemToken[] = [];
  const rawLines: string[] = [];
  let j = lineIndex;

  let currentItem: ListItemToken | null = null;

  while (j < lines.length) {
    const itemMatch = lines[j].match(listRegex);

    if (itemMatch) {
      // New list item
      if (currentItem) {
        items.push(currentItem);
      }
      const indent = countLeadingSpaces(lines[j]);
      currentItem = {
        content: itemMatch[3],
        indent,
        marker: itemMatch[2],
      };
      rawLines.push(lines[j]);
      j++;
    } else if (!isBlankLine(lines[j]) && currentItem) {
      // Continuation of current item
      currentItem.content += '\n' + lines[j].trim();
      rawLines.push(lines[j]);
      j++;
    } else if (isBlankLine(lines[j]) && j + 1 < lines.length && lines[j + 1].match(listRegex)) {
      // Blank line between list items — loose list
      rawLines.push(lines[j]);
      j++;
    } else {
      break;
    }
  }

  if (currentItem) {
    items.push(currentItem);
  }

  const token: ListToken = {
    type: isOrdered ? TokenType.OrderedList : TokenType.UnorderedList,
    raw: rawLines.join('\n'),
    lines: rawLines,
    items,
  };

  return { token, nextLine: j };
}

// ─── Table ───────────────────────────────────────────────────────

const TABLE_ROW_REGEX = /^\|(.+)\|$/;
const TABLE_ALIGNMENT_REGEX = /^\|(\s*:?-+:?\s*\|)+$/;

function tryTokenizeTable(lines: string[], lineIndex: number): TokenizeResult | null {
  // Need at least 2 lines (header + alignment)
  if (lineIndex + 1 >= lines.length) return null;

  const headerLine = lines[lineIndex].trim();
  const alignmentLine = lines[lineIndex + 1].trim();

  if (!TABLE_ROW_REGEX.test(headerLine)) return null;
  if (!TABLE_ALIGNMENT_REGEX.test(alignmentLine)) return null;

  const rawLines: string[] = [lines[lineIndex], lines[lineIndex + 1]];
  const bodyRows: string[] = [];
  let j = lineIndex + 2;

  while (j < lines.length) {
    const trimmed = lines[j].trim();
    if (TABLE_ROW_REGEX.test(trimmed)) {
      bodyRows.push(trimmed);
      rawLines.push(lines[j]);
      j++;
    } else {
      break;
    }
  }

  const token: TableToken = {
    type: TokenType.Table,
    raw: rawLines.join('\n'),
    lines: rawLines,
    headerRow: headerLine,
    alignmentRow: alignmentLine,
    bodyRows,
  };

  return { token, nextLine: j };
}

// ─── Paragraph (default fallback) ────────────────────────────────

function tokenizeParagraph(lines: string[], lineIndex: number): TokenizeResult {
  const rawLines: string[] = [];
  let j = lineIndex;

  while (j < lines.length && !isBlankLine(lines[j])) {
    // Stop if the next line starts a new block element
    if (j > lineIndex) {
      if (HEADING_REGEX.test(lines[j])) break;
      if (HR_REGEX.test(lines[j].trim())) break;
      if (CODE_FENCE_OPEN_REGEX.test(lines[j].trim())) break;
      if (BLOCKQUOTE_REGEX.test(lines[j])) break;
      if (UNORDERED_LIST_REGEX.test(lines[j])) break;
      if (ORDERED_LIST_REGEX.test(lines[j])) break;
    }

    rawLines.push(lines[j]);
    j++;
  }

  const content = rawLines.join('\n');

  const token: ParagraphToken = {
    type: TokenType.Paragraph,
    raw: content,
    lines: rawLines,
    content,
  };

  return { token, nextLine: j };
}
