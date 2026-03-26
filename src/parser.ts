
import { tokenize } from './tokenizer';
import { parseInline } from './inline-parser';
import { renderToHtml } from './renderer';
import {
  DocumentNode,
  BlockNode,
  NodeType,
  HeadingNode,
  ParagraphNode,
  BlockquoteNode,
  CodeBlockNode,
  HorizontalRuleNode,
  ListNode,
  ListItemNode,
  TableNode,
  TableRowNode,
  TableCellNode,
  TableAlignment,
  InlineNode,
  BlockToken,
  TokenType,
  HeadingToken,
  ParagraphToken,
  CodeBlockToken,
  BlockquoteToken,
  ListToken,
  HorizontalRuleToken,
  TableToken,
} from './types';
import { normalizeLineEndings } from './utils';

/**
 * Parses a Markdown string and returns an HTML string.
 *
 * @param markdown - The raw Markdown input
 * @returns The rendered HTML string
 */
export function parse(markdown: string): string {
  const normalized = normalizeLineEndings(markdown);
  const ast = parseToAst(normalized);
  return renderToHtml(ast);
}

/**
 * Parses a Markdown string into an AST (Document node).
 * Useful for advanced use cases where you want to inspect or
 * transform the tree before rendering.
 *
 * @param markdown - The raw Markdown input
 * @returns The Document AST node
 */
export function parseToAst(markdown: string): DocumentNode {
  const normalized = normalizeLineEndings(markdown);
  const tokens = tokenize(normalized);
  const children = tokens.map(convertToken);

  return {
    type: NodeType.Document,
    children,
  };
}

// Token to AST Conversion

function convertToken(token: BlockToken): BlockNode {
  switch (token.type) {
    case TokenType.Heading:
      return convertHeading(token as HeadingToken);
    case TokenType.Paragraph:
      return convertParagraph(token as ParagraphToken);
    case TokenType.CodeBlock:
      return convertCodeBlock(token as CodeBlockToken);
    case TokenType.Blockquote:
      return convertBlockquote(token as BlockquoteToken);
    case TokenType.UnorderedList:
    case TokenType.OrderedList:
      return convertList(token as ListToken);
    case TokenType.HorizontalRule:
      return convertHorizontalRule(token as HorizontalRuleToken);
    case TokenType.Table:
      return convertTable(token as TableToken);
    default:
      // Fallback: treat as paragraph (cast needed — switch is exhaustive)
      const fallback = token as BlockToken;
      return {
        type: NodeType.Paragraph,
        children: [{ type: NodeType.Text, value: fallback.raw }],
      } as ParagraphNode;
  }
}

// Individual Converters

function convertHeading(token: HeadingToken): HeadingNode {
  return {
    type: NodeType.Heading,
    level: token.level as 1 | 2 | 3 | 4 | 5 | 6,
    children: parseInline(token.content),
  };
}

function convertParagraph(token: ParagraphToken): ParagraphNode {
  return {
    type: NodeType.Paragraph,
    children: parseInline(token.content),
  };
}

function convertCodeBlock(token: CodeBlockToken): CodeBlockNode {
  return {
    type: NodeType.CodeBlock,
    language: token.language,
    value: token.content,
  };
}

function convertBlockquote(token: BlockquoteToken): BlockquoteNode {
  // Recursively parse the blockquote content as Markdown
  const innerTokens = tokenize(token.content);
  const children = innerTokens.map(convertToken);

  return {
    type: NodeType.Blockquote,
    children,
  };
}

function convertList(token: ListToken): ListNode {
  const isOrdered = token.type === TokenType.OrderedList;
  const startNumber = isOrdered ? parseInt(token.items[0]?.marker || '1', 10) : 1;

  const children: ListItemNode[] = token.items.map((item) => ({
    type: NodeType.ListItem,
    children: parseInline(item.content) as any[],
  }));

  return {
    type: NodeType.List,
    ordered: isOrdered,
    start: startNumber,
    children,
  };
}

function convertHorizontalRule(_token: HorizontalRuleToken): HorizontalRuleNode {
  return {
    type: NodeType.HorizontalRule,
  };
}

function convertTable(token: TableToken): TableNode {
  // Parse alignment row
  const alignments = parseAlignmentRow(token.alignmentRow);

  // Parse header cells
  const headers = parseTableRow(token.headerRow, alignments);

  // Parse body rows
  const rows: TableRowNode[] = token.bodyRows.map((row) => ({
    type: NodeType.TableRow,
    children: parseTableRow(row, alignments),
  }));

  return {
    type: NodeType.Table,
    alignments,
    headers,
    rows,
  };
}

function parseAlignmentRow(row: string): TableAlignment[] {
  const cells = row.split('|').filter((cell) => cell.trim() !== '');

  return cells.map((cell) => {
    const trimmed = cell.trim();
    const leftColon = trimmed.startsWith(':');
    const rightColon = trimmed.endsWith(':');

    if (leftColon && rightColon) return 'center';
    if (rightColon) return 'right';
    if (leftColon) return 'left';
    return 'none';
  });
}

function parseTableRow(row: string, alignments: TableAlignment[]): TableCellNode[] {
  // Remove leading/trailing pipes and split
  const stripped = row.replace(/^\|/, '').replace(/\|$/, '');
  const cells = stripped.split('|');

  return cells.map((cell, index) => ({
    type: NodeType.TableCell,
    alignment: alignments[index] || 'none',
    children: parseInline(cell.trim()),
  }));
}

// Re-exports

export { tokenize } from './tokenizer';
export { parseInline } from './inline-parser';
export { renderToHtml } from './renderer';
export * from './types';
