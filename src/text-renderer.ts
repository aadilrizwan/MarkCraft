import {
  AstNode,
  BlockNode,
  InlineNode,
  NodeType,
  DocumentNode,
  HeadingNode,
  ParagraphNode,
  BlockquoteNode,
  CodeBlockNode,
  ListNode,
  ListItemNode,
  TableNode,
  TextNode,
  EmphasisNode,
  StrongNode,
  StrikethroughNode,
  InlineCodeNode,
  LinkNode,
  ImageNode,
  TaskItemNode,
} from './types';

export interface TextRenderOptions {
  wrapWidth: number;
  bulletChar: string;
  showUrls: boolean;
  showImageAlt: boolean;
  indentString: string;
  uppercaseHeadings: boolean;
  hrChar: string;
  hrWidth: number;
}

const DEFAULT_TEXT_OPTIONS: TextRenderOptions = {
  wrapWidth: 80,
  bulletChar: '•',
  showUrls: true,
  showImageAlt: true,
  indentString: '  ',
  uppercaseHeadings: false,
  hrChar: '─',
  hrWidth: 40,
};

export function renderToText(document: DocumentNode, options?: Partial<TextRenderOptions>): string {
  const opts = { ...DEFAULT_TEXT_OPTIONS, ...options };
  const blocks = document.children.map(node => renderBlockText(node, opts, 0));
  return blocks.filter(b => b.length > 0).join('\n\n');
}

function renderBlockText(node: BlockNode, opts: TextRenderOptions, depth: number): string {
  switch (node.type) {
    case NodeType.Heading:
      return renderHeadingText(node, opts);
    case NodeType.Paragraph:
      return renderParagraphText(node, opts, depth);
    case NodeType.Blockquote:
      return renderBlockquoteText(node, opts, depth);
    case NodeType.CodeBlock:
      return renderCodeBlockText(node, opts);
    case NodeType.HorizontalRule:
      return opts.hrChar.repeat(opts.hrWidth);
    case NodeType.List:
      return renderListText(node, opts, depth);
    case NodeType.Table:
      return renderTableText(node, opts);
    default:
      return '';
  }
}

function renderHeadingText(node: HeadingNode, opts: TextRenderOptions): string {
  let text = renderInlinesText(node.children, opts);
  if (opts.uppercaseHeadings) {
    text = text.toUpperCase();
  }

  if (node.level === 1) {
    return `${text}\n${'='.repeat(text.length)}`;
  }
  if (node.level === 2) {
    return `${text}\n${'-'.repeat(text.length)}`;
  }
  return text;
}

function renderParagraphText(node: ParagraphNode, opts: TextRenderOptions, depth: number): string {
  const text = renderInlinesText(node.children, opts);
  const indent = opts.indentString.repeat(depth);

  if (opts.wrapWidth > 0) {
    return wrapText(text, opts.wrapWidth, indent);
  }
  return indent + text;
}

function renderBlockquoteText(node: BlockquoteNode, opts: TextRenderOptions, depth: number): string {
  const innerBlocks = node.children.map(child => renderBlockText(child, opts, depth));
  const inner = innerBlocks.join('\n\n');
  return inner.split('\n').map(line => `│ ${line}`).join('\n');
}

function renderCodeBlockText(node: CodeBlockNode, opts: TextRenderOptions): string {
  const lines = node.value.split('\n');
  const border = '┌' + '─'.repeat(opts.hrWidth - 2) + '┐';
  const bottom = '└' + '─'.repeat(opts.hrWidth - 2) + '┘';
  const paddedLines = lines.map(line => `│ ${line}`);

  if (node.language) {
    return `${border}\n│ [${node.language}]\n│\n${paddedLines.join('\n')}\n${bottom}`;
  }
  return `${border}\n${paddedLines.join('\n')}\n${bottom}`;
}

function renderListText(node: ListNode, opts: TextRenderOptions, depth: number): string {
  const indent = opts.indentString.repeat(depth);

  return node.children.map((item, index) => {
    const marker = node.ordered
      ? `${node.start + index}.`
      : opts.bulletChar;

    const content = renderListItemText(item, opts, depth + 1);
    return `${indent}${marker} ${content}`;
  }).join('\n');
}

function renderListItemText(node: ListItemNode | TaskItemNode, opts: TextRenderOptions, depth: number): string {
  if (node.type === NodeType.TaskItem) {
    const checkbox = node.checked ? '[✓]' : '[ ]';
    const content = renderInlinesText(node.children as InlineNode[], opts);
    return `${checkbox} ${content}`;
  }

  const parts: string[] = [];
  for (const child of node.children) {
    if (isBlockNode(child)) {
      parts.push(renderBlockText(child as BlockNode, opts, depth));
    } else {
      parts.push(renderInlineText(child as InlineNode, opts));
    }
  }
  return parts.join('');
}

function renderTableText(node: TableNode, opts: TextRenderOptions): string {
  const allRows = [node.headers, ...node.rows.map(r => r.children)];
  const colCount = node.headers.length;
  const colWidths: number[] = new Array(colCount).fill(0);

  for (const row of allRows) {
    for (let i = 0; i < row.length && i < colCount; i++) {
      const cellText = renderInlinesText(row[i].children, opts);
      colWidths[i] = Math.max(colWidths[i], cellText.length);
    }
  }

  const headerCells = node.headers.map((cell, i) => {
    const text = renderInlinesText(cell.children, opts);
    return text.padEnd(colWidths[i]);
  });
  const headerLine = '│ ' + headerCells.join(' │ ') + ' │';

  const separator = '├' + colWidths.map(w => '─'.repeat(w + 2)).join('┼') + '┤';
  const topBorder = '┌' + colWidths.map(w => '─'.repeat(w + 2)).join('┬') + '┐';
  const bottomBorder = '└' + colWidths.map(w => '─'.repeat(w + 2)).join('┴') + '┘';

  const bodyLines = node.rows.map(row => {
    const cells = row.children.map((cell, i) => {
      const text = renderInlinesText(cell.children, opts);
      return text.padEnd(colWidths[i] || 0);
    });
    return '│ ' + cells.join(' │ ') + ' │';
  });

  return [topBorder, headerLine, separator, ...bodyLines, bottomBorder].join('\n');
}

function renderInlinesText(nodes: InlineNode[], opts: TextRenderOptions): string {
  return nodes.map(n => renderInlineText(n, opts)).join('');
}

function renderInlineText(node: InlineNode, opts: TextRenderOptions): string {
  switch (node.type) {
    case NodeType.Text:
      return (node as TextNode).value;
    case NodeType.Emphasis:
      return renderInlinesText((node as EmphasisNode).children, opts);
    case NodeType.Strong:
      return renderInlinesText((node as StrongNode).children, opts);
    case NodeType.Strikethrough:
      return renderInlinesText((node as StrikethroughNode).children, opts);
    case NodeType.InlineCode:
      return (node as InlineCodeNode).value;
    case NodeType.Link: {
      const link = node as LinkNode;
      const text = renderInlinesText(link.children, opts);
      if (opts.showUrls && link.url !== text) {
        return `${text} (${link.url})`;
      }
      return text;
    }
    case NodeType.Image: {
      const img = node as ImageNode;
      if (opts.showImageAlt) {
        return `[Image: ${img.alt}]`;
      }
      return '';
    }
    case NodeType.LineBreak:
      return '\n';
    default:
      return '';
  }
}

function wrapText(text: string, width: number, indent: string = ''): string {
  if (text.length + indent.length <= width) {
    return indent + text;
  }

  const words = text.split(/\s+/);
  const lines: string[] = [];
  let currentLine = indent;

  for (const word of words) {
    if (currentLine.length + word.length + 1 > width && currentLine.trim().length > 0) {
      lines.push(currentLine);
      currentLine = indent + word;
    } else {
      currentLine += (currentLine.trim().length > 0 ? ' ' : '') + word;
    }
  }

  if (currentLine.trim().length > 0) {
    lines.push(currentLine);
  }

  return lines.join('\n');
}

function isBlockNode(node: any): boolean {
  return [
    NodeType.Heading, NodeType.Paragraph, NodeType.Blockquote,
    NodeType.CodeBlock, NodeType.HorizontalRule, NodeType.List,
    NodeType.Table,
  ].includes(node.type);
}

// ANSI Terminal Renderer

const ANSI_RESET = '\x1b[0m';
const ANSI_BOLD = '\x1b[1m';
const ANSI_DIM = '\x1b[2m';
const ANSI_ITALIC = '\x1b[3m';
const ANSI_UNDERLINE = '\x1b[4m';
const ANSI_STRIKETHROUGH = '\x1b[9m';
const ANSI_RED = '\x1b[31m';
const ANSI_GREEN = '\x1b[32m';
const ANSI_YELLOW = '\x1b[33m';
const ANSI_BLUE = '\x1b[34m';
const ANSI_MAGENTA = '\x1b[35m';
const ANSI_CYAN = '\x1b[36m';
const ANSI_WHITE = '\x1b[37m';
const ANSI_GRAY = '\x1b[90m';
const ANSI_BG_GRAY = '\x1b[100m';

export interface AnsiRenderOptions {
  wrapWidth: number;
  colors: boolean;
  showUrls: boolean;
  showCheckboxes: boolean;
  maxTableColWidth: number;
  hrChar: string;
  hrWidth: number;
}

const DEFAULT_ANSI_OPTIONS: AnsiRenderOptions = {
  wrapWidth: 80,
  colors: true,
  showUrls: true,
  showCheckboxes: true,
  maxTableColWidth: 30,
  hrChar: '─',
  hrWidth: 60,
};

export function renderToAnsi(
  document: DocumentNode,
  options?: Partial<AnsiRenderOptions>,
): string {
  const opts = { ...DEFAULT_ANSI_OPTIONS, ...options };
  const blocks = document.children.map(node => renderBlockAnsi(node, opts, 0));
  return blocks.filter(b => b.length > 0).join('\n\n') + '\n';
}

function renderBlockAnsi(node: BlockNode, opts: AnsiRenderOptions, depth: number): string {
  switch (node.type) {
    case NodeType.Heading:
      return renderHeadingAnsi(node as HeadingNode, opts);
    case NodeType.Paragraph:
      return renderParagraphAnsi(node as ParagraphNode, opts, depth);
    case NodeType.Blockquote:
      return renderBlockquoteAnsi(node as BlockquoteNode, opts, depth);
    case NodeType.CodeBlock:
      return renderCodeBlockAnsi(node as CodeBlockNode, opts);
    case NodeType.HorizontalRule:
      return opts.colors
        ? `${ANSI_DIM}${opts.hrChar.repeat(opts.hrWidth)}${ANSI_RESET}`
        : opts.hrChar.repeat(opts.hrWidth);
    case NodeType.List:
      return renderListAnsi(node as ListNode, opts, depth);
    case NodeType.Table:
      return renderTableAnsi(node as TableNode, opts);
    default:
      return '';
  }
}

function renderHeadingAnsi(node: HeadingNode, opts: AnsiRenderOptions): string {
  const text = renderInlinesAnsi(node.children, opts);

  if (!opts.colors) {
    return text;
  }

  const levelStyles: Record<number, string> = {
    1: `${ANSI_BOLD}${ANSI_MAGENTA}`,
    2: `${ANSI_BOLD}${ANSI_CYAN}`,
    3: `${ANSI_BOLD}${ANSI_BLUE}`,
    4: `${ANSI_BOLD}${ANSI_GREEN}`,
    5: ANSI_BOLD,
    6: `${ANSI_BOLD}${ANSI_GRAY}`,
  };

  const prefix = '#'.repeat(node.level);
  const style = levelStyles[node.level] ?? ANSI_BOLD;
  return `${style}${prefix} ${text}${ANSI_RESET}`;
}

function renderParagraphAnsi(node: ParagraphNode, opts: AnsiRenderOptions, depth: number): string {
  const text = renderInlinesAnsi(node.children, opts);
  const indent = '  '.repeat(depth);

  if (opts.wrapWidth > 0) {
    return wrapText(text, opts.wrapWidth - indent.length * 2, indent);
  }
  return indent + text;
}

function renderBlockquoteAnsi(node: BlockquoteNode, opts: AnsiRenderOptions, depth: number): string {
  const innerBlocks = node.children.map(child => renderBlockAnsi(child, opts, depth));
  const inner = innerBlocks.join('\n\n');
  const bar = opts.colors ? `${ANSI_GRAY}▎${ANSI_RESET} ` : '│ ';
  return inner.split('\n').map(line => `${bar}${line}`).join('\n');
}

function renderCodeBlockAnsi(node: CodeBlockNode, opts: AnsiRenderOptions): string {
  const lines = node.value.split('\n');
  if (lines[lines.length - 1] === '') lines.pop();

  const langLabel = node.language
    ? (opts.colors ? `${ANSI_GRAY} ${node.language} ${ANSI_RESET}` : ` [${node.language}] `)
    : '';

  const border = opts.colors
    ? `${ANSI_GRAY}${opts.hrChar.repeat(opts.hrWidth)}${ANSI_RESET}`
    : opts.hrChar.repeat(opts.hrWidth);

  const codeLines = lines.map(line =>
    opts.colors
      ? `${ANSI_BG_GRAY}  ${line.padEnd(opts.hrWidth - 4)}  ${ANSI_RESET}`
      : `  ${line}`
  );

  if (langLabel) {
    return [border, langLabel, ...codeLines, border].join('\n');
  }
  return [border, ...codeLines, border].join('\n');
}

function renderListAnsi(node: ListNode, opts: AnsiRenderOptions, depth: number): string {
  const indent = '  '.repeat(depth);

  return node.children.map((item, index) => {
    const marker = node.ordered
      ? (opts.colors ? `${ANSI_YELLOW}${node.start + index}.${ANSI_RESET}` : `${node.start + index}.`)
      : (opts.colors ? `${ANSI_CYAN}•${ANSI_RESET}` : '•');

    const content = renderListItemAnsi(item as ListItemNode, opts, depth + 1);
    return `${indent}${marker} ${content}`;
  }).join('\n');
}

function renderListItemAnsi(node: ListItemNode, opts: AnsiRenderOptions, depth: number): string {
  const nodeAny = node as any;
  if (nodeAny.type === NodeType.TaskItem || nodeAny.type === 'task_item') {
    const taskNode = node as any;
    const checkbox = taskNode.checked
      ? (opts.colors ? `${ANSI_GREEN}[✓]${ANSI_RESET}` : '[✓]')
      : (opts.colors ? `${ANSI_GRAY}[ ]${ANSI_RESET}` : '[ ]');
    const content = renderInlinesAnsi(taskNode.children as InlineNode[], opts);
    return `${checkbox} ${content}`;
  }

  const parts: string[] = [];
  for (const child of node.children) {
    if (isBlockNode(child)) {
      parts.push(renderBlockAnsi(child as BlockNode, opts, depth));
    } else {
      parts.push(renderInlineAnsi(child as InlineNode, opts));
    }
  }
  return parts.join('');
}

function renderTableAnsi(node: TableNode, opts: AnsiRenderOptions): string {
  const allRows = [node.headers, ...node.rows.map(r => r.children)];
  const colCount = node.headers.length;
  const colWidths: number[] = new Array(colCount).fill(0);
  const maxW = opts.maxTableColWidth;

  for (const row of allRows) {
    for (let i = 0; i < Math.min(row.length, colCount); i++) {
      const cellText = renderInlinesText(row[i].children, {
        wrapWidth: 0,
        bulletChar: '•',
        showUrls: false,
        showImageAlt: true,
        indentString: '  ',
        uppercaseHeadings: false,
        hrChar: '─',
        hrWidth: 40,
      });
      colWidths[i] = Math.min(maxW, Math.max(colWidths[i], cellText.length));
    }
  }

  const plainOpts: TextRenderOptions = {
    wrapWidth: 0,
    bulletChar: '•',
    showUrls: false,
    showImageAlt: true,
    indentString: '  ',
    uppercaseHeadings: false,
    hrChar: '─',
    hrWidth: 40,
  };

  const headerCells = node.headers.map((cell, i) => {
    const text = renderInlinesText(cell.children, plainOpts);
    const truncated = text.slice(0, colWidths[i]).padEnd(colWidths[i]);
    return opts.colors ? `${ANSI_BOLD}${truncated}${ANSI_RESET}` : truncated;
  });

  const topBorder = '┌' + colWidths.map(w => '─'.repeat(w + 2)).join('┬') + '┐';
  const separator = '├' + colWidths.map(w => '─'.repeat(w + 2)).join('┼') + '┤';
  const bottomBorder = '└' + colWidths.map(w => '─'.repeat(w + 2)).join('┴') + '┘';

  const headerLine = '│ ' + headerCells.join(' │ ') + ' │';

  const bodyLines = node.rows.map(row =>
    '│ ' + row.children.map((cell, i) => {
      const text = renderInlinesText(cell.children, plainOpts);
      return text.slice(0, colWidths[i] || 0).padEnd(colWidths[i] || 0);
    }).join(' │ ') + ' │'
  );

  if (opts.colors) {
    return [
      `${ANSI_GRAY}${topBorder}${ANSI_RESET}`,
      headerLine,
      `${ANSI_GRAY}${separator}${ANSI_RESET}`,
      ...bodyLines,
      `${ANSI_GRAY}${bottomBorder}${ANSI_RESET}`,
    ].join('\n');
  }

  return [topBorder, headerLine, separator, ...bodyLines, bottomBorder].join('\n');
}

function renderInlinesAnsi(nodes: InlineNode[], opts: AnsiRenderOptions): string {
  return nodes.map(n => renderInlineAnsi(n, opts)).join('');
}

function renderInlineAnsi(node: InlineNode, opts: AnsiRenderOptions): string {
  if (!opts.colors) {
    return renderInlineText(node, {
      wrapWidth: 0,
      bulletChar: '•',
      showUrls: opts.showUrls,
      showImageAlt: true,
      indentString: '  ',
      uppercaseHeadings: false,
      hrChar: '─',
      hrWidth: 40,
    });
  }

  switch (node.type) {
    case NodeType.Text:
      return (node as TextNode).value;
    case NodeType.Emphasis:
      return `${ANSI_ITALIC}${renderInlinesAnsi((node as EmphasisNode).children, opts)}${ANSI_RESET}`;
    case NodeType.Strong:
      return `${ANSI_BOLD}${renderInlinesAnsi((node as StrongNode).children, opts)}${ANSI_RESET}`;
    case NodeType.Strikethrough:
      return `${ANSI_STRIKETHROUGH}${renderInlinesAnsi((node as StrikethroughNode).children, opts)}${ANSI_RESET}`;
    case NodeType.InlineCode:
      return `${ANSI_BG_GRAY} ${(node as InlineCodeNode).value} ${ANSI_RESET}`;
    case NodeType.Link: {
      const lk = node as LinkNode;
      const text = renderInlinesAnsi(lk.children, opts);
      const coloredText = `${ANSI_UNDERLINE}${ANSI_BLUE}${text}${ANSI_RESET}`;
      if (opts.showUrls && lk.url !== text) {
        return `${coloredText} ${ANSI_GRAY}(${lk.url})${ANSI_RESET}`;
      }
      return coloredText;
    }
    case NodeType.Image: {
      const img = node as ImageNode;
      return `${ANSI_GRAY}[Image: ${ANSI_RESET}${img.alt}${ANSI_GRAY}]${ANSI_RESET}`;
    }
    case NodeType.LineBreak:
      return '\n';
    default:
      return '';
  }
}

