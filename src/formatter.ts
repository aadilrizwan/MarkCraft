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
  TableCellNode,
  TextNode,
  EmphasisNode,
  StrongNode,
  StrikethroughNode,
  InlineCodeNode,
  LinkNode,
  ImageNode,
  TaskItemNode,
} from './types';

export interface FormatterOptions {
  emphasisChar: '*' | '_';
  bulletChar: '*' | '-' | '+';
  fenceChar: '`' | '~';
  fenceLength: number;
  headingStyle: 'atx' | 'setext';
  hrStyle: '---' | '***' | '___';
  headingTrailingHash: boolean;
  blockSeparator: number;
  listIndent: number;
}

const DEFAULT_FORMATTER_OPTIONS: FormatterOptions = {
  emphasisChar: '*',
  bulletChar: '-',
  fenceChar: '`',
  fenceLength: 3,
  headingStyle: 'atx',
  hrStyle: '---',
  headingTrailingHash: false,
  blockSeparator: 1,
  listIndent: 2,
};

export function formatMarkdown(document: DocumentNode, options?: Partial<FormatterOptions>): string {
  const opts = { ...DEFAULT_FORMATTER_OPTIONS, ...options };
  const separator = '\n'.repeat(opts.blockSeparator + 1);

  const blocks = document.children.map(node => formatBlock(node, opts, 0));
  return blocks.filter(b => b.length > 0).join(separator) + '\n';
}

function formatBlock(node: BlockNode, opts: FormatterOptions, depth: number): string {
  switch (node.type) {
    case NodeType.Heading:
      return formatHeading(node, opts);
    case NodeType.Paragraph:
      return formatParagraph(node, opts);
    case NodeType.Blockquote:
      return formatBlockquote(node, opts, depth);
    case NodeType.CodeBlock:
      return formatCodeBlock(node, opts);
    case NodeType.HorizontalRule:
      return opts.hrStyle;
    case NodeType.List:
      return formatList(node, opts, depth);
    case NodeType.Table:
      return formatTable(node, opts);
    default:
      return '';
  }
}

function formatHeading(node: HeadingNode, opts: FormatterOptions): string {
  const content = formatInlines(node.children, opts);

  // setext only works for h1/h2
  if (opts.headingStyle === 'setext' && node.level <= 2) {
    const underlineChar = node.level === 1 ? '=' : '-';
    return `${content}\n${underlineChar.repeat(content.length)}`;
  }

  const hashes = '#'.repeat(node.level);
  const trailing = opts.headingTrailingHash ? ` ${hashes}` : '';
  return `${hashes} ${content}${trailing}`;
}

function formatParagraph(node: ParagraphNode, opts: FormatterOptions): string {
  return formatInlines(node.children, opts);
}

function formatBlockquote(node: BlockquoteNode, opts: FormatterOptions, depth: number): string {
  const separator = '\n'.repeat(opts.blockSeparator + 1);
  const inner = node.children
    .map(child => formatBlock(child, opts, depth))
    .join(separator);

  return inner.split('\n').map(line => {
    if (line.trim() === '') return '>';
    return `> ${line}`;
  }).join('\n');
}

function formatCodeBlock(node: CodeBlockNode, opts: FormatterOptions): string {
  const fence = opts.fenceChar.repeat(opts.fenceLength);
  const lang = node.language || '';
  return `${fence}${lang}\n${node.value}\n${fence}`;
}

function formatList(node: ListNode, opts: FormatterOptions, depth: number): string {
  const indent = ' '.repeat(opts.listIndent * depth);

  return node.children.map((item, index) => {
    const marker = node.ordered
      ? `${node.start + index}.`
      : opts.bulletChar;

    const content = formatListItem(item, opts, depth);
    return `${indent}${marker} ${content}`;
  }).join('\n');
}

function formatListItem(node: ListItemNode | TaskItemNode, opts: FormatterOptions, depth: number): string {
  if (node.type === NodeType.TaskItem) {
    const checkbox = node.checked ? '[x]' : '[ ]';
    return `${checkbox} ${formatInlines(node.children as InlineNode[], opts)}`;
  }

  const parts: string[] = [];
  for (const child of node.children) {
    if (isBlockNode(child)) {
      parts.push(formatBlock(child as BlockNode, opts, depth + 1));
    } else {
      parts.push(formatInline(child as InlineNode, opts));
    }
  }
  return parts.join('');
}

function formatTable(node: TableNode, opts: FormatterOptions): string {
  const colCount = node.headers.length;
  const allRows = [node.headers, ...node.rows.map(r => r.children)];
  const colWidths: number[] = new Array(colCount).fill(3);

  for (const row of allRows) {
    for (let i = 0; i < row.length && i < colCount; i++) {
      const cellText = formatInlines(row[i].children, opts);
      colWidths[i] = Math.max(colWidths[i], cellText.length);
    }
  }

  const headerCells = node.headers.map((cell, i) => {
    return formatInlines(cell.children, opts).padEnd(colWidths[i]);
  });
  const headerLine = `| ${headerCells.join(' | ')} |`;

  const alignCells = node.alignments.map((align, i) => {
    const width = colWidths[i];
    switch (align) {
      case 'left': return ':' + '-'.repeat(width - 1);
      case 'right': return '-'.repeat(width - 1) + ':';
      case 'center': return ':' + '-'.repeat(width - 2) + ':';
      default: return '-'.repeat(width);
    }
  });
  const alignLine = `| ${alignCells.join(' | ')} |`;

  const bodyLines = node.rows.map(row => {
    const cells = row.children.map((cell, i) => {
      return formatInlines(cell.children, opts).padEnd(colWidths[i] || 3);
    });
    return `| ${cells.join(' | ')} |`;
  });

  return [headerLine, alignLine, ...bodyLines].join('\n');
}

function formatInlines(nodes: InlineNode[], opts: FormatterOptions): string {
  return nodes.map(n => formatInline(n, opts)).join('');
}

function formatInline(node: InlineNode, opts: FormatterOptions): string {
  switch (node.type) {
    case NodeType.Text:
      return (node as TextNode).value;
    case NodeType.Emphasis: {
      const inner = formatInlines((node as EmphasisNode).children, opts);
      return `${opts.emphasisChar}${inner}${opts.emphasisChar}`;
    }
    case NodeType.Strong: {
      const inner = formatInlines((node as StrongNode).children, opts);
      const d = opts.emphasisChar.repeat(2);
      return `${d}${inner}${d}`;
    }
    case NodeType.Strikethrough: {
      const inner = formatInlines((node as StrikethroughNode).children, opts);
      return `~~${inner}~~`;
    }
    case NodeType.InlineCode:
      return `\`${(node as InlineCodeNode).value}\``;
    case NodeType.Link: {
      const link = node as LinkNode;
      const text = formatInlines(link.children, opts);
      const title = link.title ? ` "${link.title}"` : '';
      return `[${text}](${link.url}${title})`;
    }
    case NodeType.Image: {
      const img = node as ImageNode;
      const title = img.title ? ` "${img.title}"` : '';
      return `![${img.alt}](${img.url}${title})`;
    }
    case NodeType.LineBreak:
      return '  \n';
    default:
      return '';
  }
}

function isBlockNode(node: any): boolean {
  return [
    NodeType.Heading, NodeType.Paragraph, NodeType.Blockquote,
    NodeType.CodeBlock, NodeType.HorizontalRule, NodeType.List,
    NodeType.Table,
  ].includes(node.type);
}
