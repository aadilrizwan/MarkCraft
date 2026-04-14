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
