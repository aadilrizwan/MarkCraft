
import {
  InlineNode,
  NodeType,
  TextNode,
  EmphasisNode,
  StrongNode,
  InlineCodeNode,
  LinkNode,
  ImageNode,
  LineBreakNode,
  StrikethroughNode,
} from './types';
import { escapeHtml, isEscaped, ESCAPABLE_CHARS } from './utils';


export function parseInline(text: string): InlineNode[] {
  const nodes: InlineNode[] = [];
  let i = 0;
  let textBuffer = '';

  function flushText(): void {
    if (textBuffer.length > 0) {
      nodes.push({ type: NodeType.Text, value: textBuffer } as TextNode);
      textBuffer = '';
    }
  }

  while (i < text.length) {
    // Hard line break (two trailing spaces + newline)
    if (text[i] === ' ' && i + 2 < text.length && text[i + 1] === ' ' && text[i + 2] === '\n') {
      flushText();
      nodes.push({ type: NodeType.LineBreak } as LineBreakNode);
      i += 3;
      continue;
    }

    // Backslash escape
    if (text[i] === '\\' && i + 1 < text.length && ESCAPABLE_CHARS.has(text[i + 1])) {
      textBuffer += text[i + 1];
      i += 2;
      continue;
    }

    // Inline code
    if (text[i] === '`') {
      const result = tryParseInlineCode(text, i);
      if (result) {
        flushText();
        nodes.push(result.node);
        i = result.end;
        continue;
      }
    }

    // Image (must check before link since it starts with ![)
    if (text[i] === '!' && i + 1 < text.length && text[i + 1] === '[') {
      const result = tryParseImage(text, i);
      if (result) {
        flushText();
        nodes.push(result.node);
        i = result.end;
        continue;
      }
    }

    // Link
    if (text[i] === '[') {
      const result = tryParseLink(text, i);
      if (result) {
        flushText();
        nodes.push(result.node);
        i = result.end;
        continue;
      }
    }

    // Strikethrough ~~text~~
    if (text[i] === '~' && i + 1 < text.length && text[i + 1] === '~') {
      const result = tryParseStrikethrough(text, i);
      if (result) {
        flushText();
        nodes.push(result.node);
        i = result.end;
        continue;
      }
    }

    // Strong and Emphasis (* and _)
    if (text[i] === '*' || text[i] === '_') {
      const result = tryParseEmphasis(text, i);
      if (result) {
        flushText();
        nodes.push(result.node);
        i = result.end;
        continue;
      }
    }

    // Newline (soft break)
    if (text[i] === '\n') {
      textBuffer += ' ';
      i++;
      continue;
    }

    // Regular character
    textBuffer += text[i];
    i++;
  }

  flushText();
  return nodes;
}


interface ParseResult {
  node: InlineNode;
  end: number;
}


function tryParseInlineCode(text: string, start: number): ParseResult | null {
  // Count opening backticks
  let openTicks = 0;
  let i = start;
  while (i < text.length && text[i] === '`') {
    openTicks++;
    i++;
  }

  // Find matching closing backticks
  let j = i;
  while (j < text.length) {
    if (text[j] === '`') {
      let closeTicks = 0;
      let k = j;
      while (k < text.length && text[k] === '`') {
        closeTicks++;
        k++;
      }
      if (closeTicks === openTicks) {
        let content = text.slice(i, j);
        // Strip one leading and one trailing space if both exist
        if (content.length >= 2 && content[0] === ' ' && content[content.length - 1] === ' ') {
          content = content.slice(1, -1);
        }
        return {
          node: { type: NodeType.InlineCode, value: content } as InlineCodeNode,
          end: k,
        };
      }
      j = k;
    } else {
      j++;
    }
  }

  return null;
}


function tryParseEmphasis(text: string, start: number): ParseResult | null {
  const char = text[start];
  let delimCount = 0;
  let i = start;

  while (i < text.length && text[i] === char) {
    delimCount++;
    i++;
  }

  if (delimCount > 3) return null;

  // Find the matching closing delimiter
  const closeDelim = char.repeat(delimCount);
  let searchPos = i;
  let closingPos = -1;

  while (searchPos < text.length) {
    const idx = text.indexOf(closeDelim, searchPos);
    if (idx === -1) break;

    // Make sure this isn't escaped
    if (!isEscaped(text, idx)) {
      // Make sure the closing delimiter count matches exactly
      let endCount = 0;
      let k = idx;
      while (k < text.length && text[k] === char) {
        endCount++;
        k++;
      }
      if (endCount === delimCount) {
        closingPos = idx;
        break;
      }
    }
    searchPos = idx + 1;
  }

  if (closingPos === -1) return null;

  const innerText = text.slice(i, closingPos);
  if (innerText.trim().length === 0) return null;

  const innerNodes = parseInline(innerText);

  if (delimCount === 3) {
    // bold italic → <strong><em>...</em></strong>
    const emphNode: EmphasisNode = { type: NodeType.Emphasis, children: innerNodes };
    const strongNode: StrongNode = { type: NodeType.Strong, children: [emphNode] };
    return {
      node: strongNode,
      end: closingPos + delimCount,
    };
  }

  if (delimCount === 2) {
    // **bold** → <strong>
    return {
      node: { type: NodeType.Strong, children: innerNodes } as StrongNode,
      end: closingPos + delimCount,
    };
  }

  // *italic* → <em>
  return {
    node: { type: NodeType.Emphasis, children: innerNodes } as EmphasisNode,
    end: closingPos + delimCount,
  };
}


function tryParseStrikethrough(text: string, start: number): ParseResult | null {
  if (start + 1 >= text.length || text[start + 1] !== '~') return null;

  const i = start + 2;
  const closeIdx = text.indexOf('~~', i);

  if (closeIdx === -1) return null;

  const innerText = text.slice(i, closeIdx);
  if (innerText.trim().length === 0) return null;

  const innerNodes = parseInline(innerText);

  return {
    node: { type: NodeType.Strikethrough, children: innerNodes } as StrikethroughNode,
    end: closeIdx + 2,
  };
}


function tryParseLink(text: string, start: number): ParseResult | null {
  // [link text](url "optional title")
  if (text[start] !== '[') return null;

  // Find closing bracket
  let bracketDepth = 1;
  let i = start + 1;
  while (i < text.length && bracketDepth > 0) {
    if (text[i] === '[' && !isEscaped(text, i)) bracketDepth++;
    if (text[i] === ']' && !isEscaped(text, i)) bracketDepth--;
    i++;
  }

  if (bracketDepth !== 0) return null;

  const closeBracketPos = i - 1;
  const linkText = text.slice(start + 1, closeBracketPos);

  // Must be followed by (
  if (i >= text.length || text[i] !== '(') return null;

  // Find closing paren
  const parenStart = i + 1;
  let parenDepth = 1;
  let j = parenStart;
  while (j < text.length && parenDepth > 0) {
    if (text[j] === '(') parenDepth++;
    if (text[j] === ')') parenDepth--;
    j++;
  }

  if (parenDepth !== 0) return null;

  const parenContent = text.slice(parenStart, j - 1).trim();
  const { url, title } = parseUrlAndTitle(parenContent);

  const children = parseInline(linkText);

  return {
    node: {
      type: NodeType.Link,
      url,
      title,
      children,
    } as LinkNode,
    end: j,
  };
}


function tryParseImage(text: string, start: number): ParseResult | null {
  // ![alt text](url "optional title")
  if (text[start] !== '!' || start + 1 >= text.length || text[start + 1] !== '[') return null;

  // Find closing bracket for alt text
  let i = start + 2;
  let bracketDepth = 1;
  while (i < text.length && bracketDepth > 0) {
    if (text[i] === '[' && !isEscaped(text, i)) bracketDepth++;
    if (text[i] === ']' && !isEscaped(text, i)) bracketDepth--;
    i++;
  }

  if (bracketDepth !== 0) return null;

  const altText = text.slice(start + 2, i - 1);

  // Must be followed by (
  if (i >= text.length || text[i] !== '(') return null;

  // Find closing paren
  const parenStart = i + 1;
  let parenDepth = 1;
  let j = parenStart;
  while (j < text.length && parenDepth > 0) {
    if (text[j] === '(') parenDepth++;
    if (text[j] === ')') parenDepth--;
    j++;
  }

  if (parenDepth !== 0) return null;

  const parenContent = text.slice(parenStart, j - 1).trim();
  const { url, title } = parseUrlAndTitle(parenContent);

  return {
    node: {
      type: NodeType.Image,
      url,
      alt: altText,
      title,
    } as ImageNode,
    end: j,
  };
}


function parseUrlAndTitle(content: string): { url: string; title: string | null } {
  const trimmed = content.trim();

  // Check for title in quotes at the end
  const titleMatch = trimmed.match(/^(.+?)\s+"(.*)"$/) || trimmed.match(/^(.+?)\s+'(.*)'$/);

  if (titleMatch) {
    return {
      url: titleMatch[1].trim(),
      title: titleMatch[2],
    };
  }

  return { url: trimmed, title: null };
}
