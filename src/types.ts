/**
 * AST Node types for the Markcraft Markdown parser.
 * Each node represents a distinct Markdown element in the parsed tree.
 */

// ─── Node Type Enum ──────────────────────────────────────────────

export enum NodeType {
  Document = 'document',
  Heading = 'heading',
  Paragraph = 'paragraph',
  Blockquote = 'blockquote',
  CodeBlock = 'code_block',
  HorizontalRule = 'horizontal_rule',
  List = 'list',
  ListItem = 'list_item',
  Table = 'table',
  TableRow = 'table_row',
  TableCell = 'table_cell',
  Text = 'text',
  Emphasis = 'emphasis',
  Strong = 'strong',
  InlineCode = 'inline_code',
  Link = 'link',
  Image = 'image',
  LineBreak = 'line_break',
  ThematicBreak = 'thematic_break',
  Strikethrough = 'strikethrough',
  TaskItem = 'task_item',
  HtmlEntity = 'html_entity',
}

// ─── Base Node ───────────────────────────────────────────────────

export interface BaseNode {
  type: NodeType;
}

// ─── Block-Level Nodes ───────────────────────────────────────────

export interface DocumentNode extends BaseNode {
  type: NodeType.Document;
  children: BlockNode[];
}

export interface HeadingNode extends BaseNode {
  type: NodeType.Heading;
  level: 1 | 2 | 3 | 4 | 5 | 6;
  children: InlineNode[];
}

export interface ParagraphNode extends BaseNode {
  type: NodeType.Paragraph;
  children: InlineNode[];
}

export interface BlockquoteNode extends BaseNode {
  type: NodeType.Blockquote;
  children: BlockNode[];
}

export interface CodeBlockNode extends BaseNode {
  type: NodeType.CodeBlock;
  language: string | null;
  value: string;
}

export interface HorizontalRuleNode extends BaseNode {
  type: NodeType.HorizontalRule;
}

export interface ListNode extends BaseNode {
  type: NodeType.List;
  ordered: boolean;
  start: number;
  children: ListItemNode[];
}

export interface ListItemNode extends BaseNode {
  type: NodeType.ListItem;
  children: (BlockNode | InlineNode)[];
}

export interface TaskItemNode extends BaseNode {
  type: NodeType.TaskItem;
  checked: boolean;
  children: InlineNode[];
}

export interface TableNode extends BaseNode {
  type: NodeType.Table;
  alignments: TableAlignment[];
  headers: TableCellNode[];
  rows: TableRowNode[];
}

export interface TableRowNode extends BaseNode {
  type: NodeType.TableRow;
  children: TableCellNode[];
}

export interface TableCellNode extends BaseNode {
  type: NodeType.TableCell;
  alignment: TableAlignment;
  children: InlineNode[];
}

export type TableAlignment = 'left' | 'center' | 'right' | 'none';

// ─── Inline-Level Nodes ──────────────────────────────────────────

export interface TextNode extends BaseNode {
  type: NodeType.Text;
  value: string;
}

export interface EmphasisNode extends BaseNode {
  type: NodeType.Emphasis;
  children: InlineNode[];
}

export interface StrongNode extends BaseNode {
  type: NodeType.Strong;
  children: InlineNode[];
}

export interface StrikethroughNode extends BaseNode {
  type: NodeType.Strikethrough;
  children: InlineNode[];
}

export interface InlineCodeNode extends BaseNode {
  type: NodeType.InlineCode;
  value: string;
}

export interface LinkNode extends BaseNode {
  type: NodeType.Link;
  url: string;
  title: string | null;
  children: InlineNode[];
}

export interface ImageNode extends BaseNode {
  type: NodeType.Image;
  url: string;
  alt: string;
  title: string | null;
}

export interface LineBreakNode extends BaseNode {
  type: NodeType.LineBreak;
}

export interface HtmlEntityNode extends BaseNode {
  type: NodeType.HtmlEntity;
  value: string;
}

// ─── Union Types ────────────────────────────────────────────────

export type BlockNode =
  | HeadingNode
  | ParagraphNode
  | BlockquoteNode
  | CodeBlockNode
  | HorizontalRuleNode
  | ListNode
  | TableNode;

export type InlineNode =
  | TextNode
  | EmphasisNode
  | StrongNode
  | StrikethroughNode
  | InlineCodeNode
  | LinkNode
  | ImageNode
  | LineBreakNode
  | HtmlEntityNode;

export type AstNode = DocumentNode | BlockNode | InlineNode | ListItemNode | TaskItemNode | TableRowNode | TableCellNode;

// ─── Token Types (used by tokenizer) ─────────────────────────────

export enum TokenType {
  Heading = 'heading',
  Paragraph = 'paragraph',
  BlankLine = 'blank_line',
  CodeBlock = 'code_block',
  Blockquote = 'blockquote',
  UnorderedList = 'unordered_list',
  OrderedList = 'ordered_list',
  HorizontalRule = 'horizontal_rule',
  Table = 'table',
}

export interface Token {
  type: TokenType;
  raw: string;
  lines: string[];
}

export interface HeadingToken extends Token {
  type: TokenType.Heading;
  level: number;
  content: string;
}

export interface ParagraphToken extends Token {
  type: TokenType.Paragraph;
  content: string;
}

export interface CodeBlockToken extends Token {
  type: TokenType.CodeBlock;
  language: string | null;
  content: string;
}

export interface BlockquoteToken extends Token {
  type: TokenType.Blockquote;
  content: string;
}

export interface ListToken extends Token {
  type: TokenType.UnorderedList | TokenType.OrderedList;
  items: ListItemToken[];
}

export interface ListItemToken {
  content: string;
  indent: number;
  marker: string;
}

export interface HorizontalRuleToken extends Token {
  type: TokenType.HorizontalRule;
}

export interface TableToken extends Token {
  type: TokenType.Table;
  headerRow: string;
  alignmentRow: string;
  bodyRows: string[];
}

export type BlockToken =
  | HeadingToken
  | ParagraphToken
  | CodeBlockToken
  | BlockquoteToken
  | ListToken
  | HorizontalRuleToken
  | TableToken;
