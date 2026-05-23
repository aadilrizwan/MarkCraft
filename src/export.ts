import {
  DocumentNode,
  BlockNode,
  InlineNode,
  AstNode,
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
  TextNode,
  EmphasisNode,
  StrongNode,
  StrikethroughNode,
  InlineCodeNode,
  LinkNode,
  ImageNode,
  LineBreakNode,
  TableAlignment,
} from './types';
import { extractText } from './visitors';

//  MarkCraft JSON Types

export interface JsonExportOptions {
  includeRaw?: boolean;
  indent?: number;
  includeParentRefs?: boolean;
  includeStats?: boolean;
}

//  MDAST Types (unifiedjs spec)

export interface MdastRoot {
  type: 'root';
  children: MdastNode[];
}

export interface MdastParent {
  type: string;
  children: MdastNode[];
}

export interface MdastLeaf {
  type: string;
  value?: string;
}

export type MdastNode = MdastParent | MdastLeaf | MdastSpecialNode;

export interface MdastSpecialNode {
  type: string;
  [key: string]: unknown;
}

//  Pandoc JSON Types

export interface PandocDocument {
  'pandoc-api-version': number[];
  meta: Record<string, unknown>;
  blocks: PandocBlock[];
}

export interface PandocBlock {
  t: string;
  c?: PandocContent;
}

export type PandocContent =
  | PandocBlock[]
  | PandocInline[]
  | PandocInline[][]
  | string
  | number
  | [string, string[], string[][]]
  | [PandocAttr, PandocInline[][]][]
  | unknown;

export interface PandocInline {
  t: string;
  c?: unknown;
}

export interface PandocAttr {
  id?: string;
  classes?: string[];
  kvs?: [string, string][];
}

//  MarkCraft JSON Export / Import

export function toJson(
  doc: DocumentNode,
  options: JsonExportOptions = {},
): object {
  const opts: Required<JsonExportOptions> = {
    includeRaw: false,
    indent: 0,
    includeParentRefs: false,
    includeStats: false,
    ...options,
  };

  return serializeNode(doc, opts, null, 0);
}


export function fromJson(json: unknown): DocumentNode {
  if (typeof json !== 'object' || json === null) {
    throw new Error('fromJson: expected an object');
  }
  const obj = json as Record<string, unknown>;
  if (obj['type'] !== NodeType.Document) {
    throw new Error(`fromJson: expected root type "document", got "${obj['type']}"`);
  }
  return deserializeNode(obj) as DocumentNode;
}

function serializeNode(
  node: AstNode,
  opts: Required<JsonExportOptions>,
  _parent: AstNode | null,
  _depth: number,
): object {
  const base: Record<string, unknown> = { type: node.type };

  if (opts.includeStats && node.type === NodeType.Text) {
    const text = (node as TextNode).value;
    base['_charCount'] = text.length;
    base['_wordCount'] = text.split(/\s+/).filter(Boolean).length;
  }

  switch (node.type) {
    case NodeType.Document: {
      const d = node as DocumentNode;
      base['children'] = d.children.map(c => serializeNode(c, opts, node, _depth + 1));
      break;
    }
    case NodeType.Heading: {
      const h = node as HeadingNode;
      base['level'] = h.level;
      base['children'] = h.children.map(c => serializeNode(c, opts, node, _depth + 1));
      if (opts.includeRaw) base['_text'] = extractText(h);
      break;
    }
    case NodeType.Paragraph: {
      const p = node as ParagraphNode;
      base['children'] = p.children.map(c => serializeNode(c, opts, node, _depth + 1));
      if (opts.includeRaw) base['_text'] = extractText(p);
      break;
    }
    case NodeType.Blockquote: {
      const bq = node as BlockquoteNode;
      base['children'] = bq.children.map(c => serializeNode(c, opts, node, _depth + 1));
      break;
    }
    case NodeType.CodeBlock: {
      const cb = node as CodeBlockNode;
      base['language'] = cb.language;
      base['value'] = cb.value;
      if (opts.includeStats) {
        base['_lineCount'] = cb.value.split('\n').length;
      }
      break;
    }
    case NodeType.HorizontalRule:
      break;
    case NodeType.List: {
      const l = node as ListNode;
      base['ordered'] = l.ordered;
      base['start'] = l.start;
      base['children'] = l.children.map(c => serializeNode(c, opts, node, _depth + 1));
      break;
    }
    case NodeType.ListItem: {
      const li = node as ListItemNode;
      base['children'] = li.children.map((c: AstNode) => serializeNode(c, opts, node, _depth + 1));
      break;
    }
    case NodeType.Table: {
      const t = node as TableNode;
      base['alignments'] = t.alignments;
      base['headers'] = t.headers.map(c => serializeNode(c, opts, node, _depth + 1));
      base['rows'] = t.rows.map(r => serializeNode(r, opts, node, _depth + 1));
      break;
    }
    case NodeType.TableRow: {
      const tr = node as TableRowNode;
      base['children'] = tr.children.map(c => serializeNode(c, opts, node, _depth + 1));
      break;
    }
    case NodeType.TableCell: {
      const tc = node as TableCellNode;
      base['alignment'] = tc.alignment;
      base['children'] = tc.children.map(c => serializeNode(c, opts, node, _depth + 1));
      break;
    }
    case NodeType.Text: {
      base['value'] = (node as TextNode).value;
      break;
    }
    case NodeType.Emphasis: {
      const em = node as EmphasisNode;
      base['children'] = em.children.map(c => serializeNode(c, opts, node, _depth + 1));
      break;
    }
    case NodeType.Strong: {
      const st = node as StrongNode;
      base['children'] = st.children.map(c => serializeNode(c, opts, node, _depth + 1));
      break;
    }
    case NodeType.Strikethrough: {
      const sk = node as StrikethroughNode;
      base['children'] = sk.children.map(c => serializeNode(c, opts, node, _depth + 1));
      break;
    }
    case NodeType.InlineCode: {
      base['value'] = (node as InlineCodeNode).value;
      break;
    }
    case NodeType.Link: {
      const lk = node as LinkNode;
      base['url'] = lk.url;
      base['title'] = lk.title;
      base['children'] = lk.children.map(c => serializeNode(c, opts, node, _depth + 1));
      break;
    }
    case NodeType.Image: {
      const img = node as ImageNode;
      base['url'] = img.url;
      base['alt'] = img.alt;
      base['title'] = img.title;
      break;
    }
    case NodeType.LineBreak:
      break;
  }

  return base;
}

function deserializeNode(obj: Record<string, unknown>): AstNode {
  const type = obj['type'] as NodeType;

  const deserializeChildren = (arr: unknown[]): AstNode[] =>
    arr.map(c => deserializeNode(c as Record<string, unknown>));

  switch (type) {
    case NodeType.Document:
      return {
        type,
        children: deserializeChildren(obj['children'] as unknown[] ?? []) as BlockNode[],
      } as DocumentNode;

    case NodeType.Heading:
      return {
        type,
        level: obj['level'] as 1 | 2 | 3 | 4 | 5 | 6,
        children: deserializeChildren(obj['children'] as unknown[] ?? []) as InlineNode[],
      } as HeadingNode;

    case NodeType.Paragraph:
      return {
        type,
        children: deserializeChildren(obj['children'] as unknown[] ?? []) as InlineNode[],
      } as ParagraphNode;

    case NodeType.Blockquote:
      return {
        type,
        children: deserializeChildren(obj['children'] as unknown[] ?? []) as BlockNode[],
      } as BlockquoteNode;

    case NodeType.CodeBlock:
      return {
        type,
        language: obj['language'] as string | null,
        value: obj['value'] as string,
      } as CodeBlockNode;

    case NodeType.HorizontalRule:
      return { type } as HorizontalRuleNode;

    case NodeType.List:
      return {
        type,
        ordered: obj['ordered'] as boolean,
        start: obj['start'] as number,
        children: deserializeChildren(obj['children'] as unknown[] ?? []) as ListItemNode[],
      } as ListNode;

    case NodeType.ListItem:
      return {
        type,
        children: deserializeChildren(obj['children'] as unknown[] ?? []),
      } as ListItemNode;

    case NodeType.Table:
      return {
        type,
        alignments: obj['alignments'] as TableAlignment[],
        headers: deserializeChildren(obj['headers'] as unknown[] ?? []) as TableCellNode[],
        rows: deserializeChildren(obj['rows'] as unknown[] ?? []) as TableRowNode[],
      } as TableNode;

    case NodeType.TableRow:
      return {
        type,
        children: deserializeChildren(obj['children'] as unknown[] ?? []) as TableCellNode[],
      } as TableRowNode;

    case NodeType.TableCell:
      return {
        type,
        alignment: obj['alignment'] as TableAlignment,
        children: deserializeChildren(obj['children'] as unknown[] ?? []) as InlineNode[],
      } as TableCellNode;

    case NodeType.Text:
      return { type, value: obj['value'] as string } as TextNode;

    case NodeType.Emphasis:
      return {
        type,
        children: deserializeChildren(obj['children'] as unknown[] ?? []) as InlineNode[],
      } as EmphasisNode;

    case NodeType.Strong:
      return {
        type,
        children: deserializeChildren(obj['children'] as unknown[] ?? []) as InlineNode[],
      } as StrongNode;

    case NodeType.Strikethrough:
      return {
        type,
        children: deserializeChildren(obj['children'] as unknown[] ?? []) as InlineNode[],
      } as StrikethroughNode;

    case NodeType.InlineCode:
      return { type, value: obj['value'] as string } as InlineCodeNode;

    case NodeType.Link:
      return {
        type,
        url: obj['url'] as string,
        title: obj['title'] as string | null,
        children: deserializeChildren(obj['children'] as unknown[] ?? []) as InlineNode[],
      } as LinkNode;

    case NodeType.Image:
      return {
        type,
        url: obj['url'] as string,
        alt: obj['alt'] as string,
        title: obj['title'] as string | null,
      } as ImageNode;

    case NodeType.LineBreak:
      return { type } as LineBreakNode;

    default:
      throw new Error(`fromJson: unknown node type "${type}"`);
  }
}

//  MDAST Export / Import

export function toMdast(doc: DocumentNode): MdastRoot {
  return {
    type: 'root',
    children: doc.children.map(blockToMdast),
  };
}

export function fromMdast(root: MdastRoot): DocumentNode {
  if (root.type !== 'root') {
    throw new Error(`fromMdast: expected root.type = "root", got "${root.type}"`);
  }
  return {
    type: NodeType.Document,
    children: root.children.map(mdastToBlock).filter((b): b is BlockNode => b !== null),
  };
}

function blockToMdast(node: BlockNode): MdastNode {
  switch (node.type) {
    case NodeType.Heading: {
      const h = node as HeadingNode;
      return {
        type: 'heading',
        depth: h.level,
        children: h.children.map(inlineToMdast),
      };
    }
    case NodeType.Paragraph: {
      const p = node as ParagraphNode;
      return {
        type: 'paragraph',
        children: p.children.map(inlineToMdast),
      };
    }
    case NodeType.Blockquote: {
      const bq = node as BlockquoteNode;
      return {
        type: 'blockquote',
        children: bq.children.map(blockToMdast),
      };
    }
    case NodeType.CodeBlock: {
      const cb = node as CodeBlockNode;
      return {
        type: 'code',
        lang: cb.language,
        meta: null,
        value: cb.value,
      };
    }
    case NodeType.HorizontalRule:
      return { type: 'thematicBreak' } as MdastLeaf;
    case NodeType.List: {
      const l = node as ListNode;
      return {
        type: 'list',
        ordered: l.ordered,
        start: l.ordered ? l.start : null,
        spread: false,
        children: l.children.map(item => ({
          type: 'listItem',
          spread: false,
          checked: null,
          children: (item as ListItemNode).children.map((c: AstNode) =>
            isBlockNode(c) ? blockToMdast(c as BlockNode) : { type: 'paragraph', children: [inlineToMdast(c as InlineNode)] }
          ),
        })),
      };
    }
    case NodeType.Table: {
      const t = node as TableNode;
      return {
        type: 'table',
        align: t.alignments.map(a => a === 'none' ? null : a),
        children: [
          {
            type: 'tableRow',
            children: t.headers.map(cell => ({
              type: 'tableCell',
              children: (cell as TableCellNode).children.map(inlineToMdast),
            })),
          },
          ...t.rows.map(row => ({
            type: 'tableRow',
            children: row.children.map(cell => ({
              type: 'tableCell',
              children: cell.children.map(inlineToMdast),
            })),
          })),
        ],
      };
    }
    default:
      return { type: 'paragraph', children: [{ type: 'text', value: '' }] };
  }
}

function inlineToMdast(node: InlineNode): MdastNode {
  switch (node.type) {
    case NodeType.Text:
      return { type: 'text', value: (node as TextNode).value } as MdastLeaf;
    case NodeType.Emphasis:
      return { type: 'emphasis', children: (node as EmphasisNode).children.map(inlineToMdast) };
    case NodeType.Strong:
      return { type: 'strong', children: (node as StrongNode).children.map(inlineToMdast) };
    case NodeType.Strikethrough:
      return { type: 'delete', children: (node as StrikethroughNode).children.map(inlineToMdast) };
    case NodeType.InlineCode:
      return { type: 'inlineCode', value: (node as InlineCodeNode).value } as MdastLeaf;
    case NodeType.Link: {
      const lk = node as LinkNode;
      return {
        type: 'link',
        url: lk.url,
        title: lk.title,
        children: lk.children.map(inlineToMdast),
      };
    }
    case NodeType.Image: {
      const img = node as ImageNode;
      return {
        type: 'image',
        url: img.url,
        title: img.title,
        alt: img.alt,
      };
    }
    case NodeType.LineBreak:
      return { type: 'break' } as MdastLeaf;
    default:
      return { type: 'text', value: '' } as MdastLeaf;
  }
}

function mdastToBlock(node: MdastNode): BlockNode | null {
  const n = node as Record<string, unknown>;

  switch (n['type']) {
    case 'heading':
      return {
        type: NodeType.Heading,
        level: (n['depth'] as number) as 1 | 2 | 3 | 4 | 5 | 6,
        children: ((n['children'] as MdastNode[]) ?? []).map(mdastToInline).filter((x): x is InlineNode => x !== null),
      } as HeadingNode;
    case 'paragraph':
      return {
        type: NodeType.Paragraph,
        children: ((n['children'] as MdastNode[]) ?? []).map(mdastToInline).filter((x): x is InlineNode => x !== null),
      } as ParagraphNode;
    case 'blockquote':
      return {
        type: NodeType.Blockquote,
        children: ((n['children'] as MdastNode[]) ?? []).map(mdastToBlock).filter((x): x is BlockNode => x !== null),
      } as BlockquoteNode;
    case 'code':
      return {
        type: NodeType.CodeBlock,
        language: (n['lang'] as string | null) ?? null,
        value: (n['value'] as string) ?? '',
      } as CodeBlockNode;
    case 'thematicBreak':
      return { type: NodeType.HorizontalRule } as HorizontalRuleNode;
    default:
      return null;
  }
}

function mdastToInline(node: MdastNode): InlineNode | null {
  const n = node as Record<string, unknown>;

  switch (n['type']) {
    case 'text':
      return { type: NodeType.Text, value: (n['value'] as string) ?? '' } as TextNode;
    case 'emphasis':
      return {
        type: NodeType.Emphasis,
        children: ((n['children'] as MdastNode[]) ?? []).map(mdastToInline).filter((x): x is InlineNode => x !== null),
      } as EmphasisNode;
    case 'strong':
      return {
        type: NodeType.Strong,
        children: ((n['children'] as MdastNode[]) ?? []).map(mdastToInline).filter((x): x is InlineNode => x !== null),
      } as StrongNode;
    case 'delete':
      return {
        type: NodeType.Strikethrough,
        children: ((n['children'] as MdastNode[]) ?? []).map(mdastToInline).filter((x): x is InlineNode => x !== null),
      } as StrikethroughNode;
    case 'inlineCode':
      return { type: NodeType.InlineCode, value: (n['value'] as string) ?? '' } as InlineCodeNode;
    case 'link':
      return {
        type: NodeType.Link,
        url: (n['url'] as string) ?? '',
        title: (n['title'] as string | null) ?? null,
        children: ((n['children'] as MdastNode[]) ?? []).map(mdastToInline).filter((x): x is InlineNode => x !== null),
      } as LinkNode;
    case 'image':
      return {
        type: NodeType.Image,
        url: (n['url'] as string) ?? '',
        alt: (n['alt'] as string) ?? '',
        title: (n['title'] as string | null) ?? null,
      } as ImageNode;
    case 'break':
      return { type: NodeType.LineBreak } as LineBreakNode;
    default:
      return null;
  }
}

//  Pandoc JSON Export / Import

export function toPandocJson(doc: DocumentNode): PandocDocument {
  return {
    'pandoc-api-version': [1, 23, 1],
    meta: {},
    blocks: doc.children.map(blockToPandoc),
  };
}

export function fromPandocJson(pdoc: PandocDocument): DocumentNode {
  return {
    type: NodeType.Document,
    children: (pdoc.blocks ?? []).map(pandocToBlock).filter((b): b is BlockNode => b !== null),
  };
}

function blockToPandoc(node: BlockNode): PandocBlock {
  switch (node.type) {
    case NodeType.Heading: {
      const h = node as HeadingNode;
      return {
        t: 'Header',
        c: [h.level, ['', [], []], h.children.map(inlineToPandoc)] as unknown as PandocContent,
      };
    }
    case NodeType.Paragraph:
      return { t: 'Para', c: (node as ParagraphNode).children.map(inlineToPandoc) as PandocContent };
    case NodeType.Blockquote:
      return { t: 'BlockQuote', c: (node as BlockquoteNode).children.map(blockToPandoc) as PandocContent };
    case NodeType.CodeBlock: {
      const cb = node as CodeBlockNode;
      const classes = cb.language ? [cb.language] : [];
      return { t: 'CodeBlock', c: [['', classes, []], cb.value] as unknown as PandocContent };
    }
    case NodeType.HorizontalRule:
      return { t: 'HorizontalRule' };
    case NodeType.List: {
      const l = node as ListNode;
      const items = l.children.map(item =>
        (item as ListItemNode).children.map((c: AstNode) =>
          isBlockNode(c)
            ? blockToPandoc(c as BlockNode)
            : { t: 'Para', c: [inlineToPandoc(c as InlineNode)] }
        )
      );
      if (l.ordered) {
        return { t: 'OrderedList', c: [[l.start, { t: 'Decimal' }, { t: 'Period' }], items] as unknown as PandocContent };
      }
      return { t: 'BulletList', c: items as unknown as PandocContent };
    }
    case NodeType.Table: {
      const t = node as TableNode;
      const headerRow = t.headers.map(cell => ({
        t: 'Cell',
        c: [['', [], []], { t: 'AlignDefault' }, 1, 1,
          [{ t: 'Plain', c: (cell as TableCellNode).children.map(inlineToPandoc) }]],
      }));
      return {
        t: 'Table',
        c: [
          ['', [], []],                  // Attr
          { t: 'Caption', c: [null, []] }, // Caption
          t.alignments.map(() => ({ t: 'AlignDefault' })), // ColSpec
          { t: 'TableHead', c: [['', [], []], [{ t: 'Row', c: [['', [], []], headerRow] }]] }, // Head
          [{ t: 'TableBody', c: [['', [], []], 0, [], t.rows.map(row => ({ // Body
            t: 'Row',
            c: [['', [], []], row.children.map(cell => ({
              t: 'Cell',
              c: [['', [], []], { t: 'AlignDefault' }, 1, 1,
                [{ t: 'Plain', c: cell.children.map(inlineToPandoc) }]],
            }))]
          }))] }],
          { t: 'TableFoot', c: [['', [], []], []] }, // Foot
        ] as unknown as PandocContent,
      };
    }
    default:
      return { t: 'Para', c: [] };
  }
}

function inlineToPandoc(node: InlineNode): PandocInline {
  switch (node.type) {
    case NodeType.Text:
      return { t: 'Str', c: (node as TextNode).value };
    case NodeType.Emphasis:
      return { t: 'Emph', c: (node as EmphasisNode).children.map(inlineToPandoc) as unknown };
    case NodeType.Strong:
      return { t: 'Strong', c: (node as StrongNode).children.map(inlineToPandoc) as unknown };
    case NodeType.Strikethrough:
      return { t: 'Strikeout', c: (node as StrikethroughNode).children.map(inlineToPandoc) as unknown };
    case NodeType.InlineCode:
      return { t: 'Code', c: [['', [], []], (node as InlineCodeNode).value] as unknown };
    case NodeType.Link: {
      const lk = node as LinkNode;
      return {
        t: 'Link',
        c: [['', [], []], lk.children.map(inlineToPandoc), [lk.url, lk.title ?? '']] as unknown,
      };
    }
    case NodeType.Image: {
      const img = node as ImageNode;
      return {
        t: 'Image',
        c: [['', [], []], [{ t: 'Str', c: img.alt }], [img.url, img.title ?? '']] as unknown,
      };
    }
    case NodeType.LineBreak:
      return { t: 'LineBreak' };
    default:
      return { t: 'Space' };
  }
}

function pandocToBlock(block: PandocBlock): BlockNode | null {
  switch (block.t) {
    case 'Para':
    case 'Plain': {
      const inlines = Array.isArray(block.c)
        ? (block.c as PandocInline[]).map(pandocToInline).filter((x): x is InlineNode => x !== null)
        : [];
      return { type: NodeType.Paragraph, children: inlines } as ParagraphNode;
    }
    case 'Header': {
      const c = block.c as [number, unknown, PandocInline[]];
      return {
        type: NodeType.Heading,
        level: c[0] as 1 | 2 | 3 | 4 | 5 | 6,
        children: c[2].map(pandocToInline).filter((x): x is InlineNode => x !== null),
      } as HeadingNode;
    }
    case 'CodeBlock': {
      const c = block.c as [[string, string[], unknown], string];
      return {
        type: NodeType.CodeBlock,
        language: c[0][1][0] ?? null,
        value: c[1],
      } as CodeBlockNode;
    }
    case 'BlockQuote': {
      const children = (block.c as PandocBlock[]).map(pandocToBlock).filter((x): x is BlockNode => x !== null);
      return { type: NodeType.Blockquote, children } as BlockquoteNode;
    }
    case 'HorizontalRule':
      return { type: NodeType.HorizontalRule } as HorizontalRuleNode;
    default:
      return null;
  }
}

function pandocToInline(inline: PandocInline): InlineNode | null {
  switch (inline.t) {
    case 'Str':
      return { type: NodeType.Text, value: inline.c as string } as TextNode;
    case 'Space':
      return { type: NodeType.Text, value: ' ' } as TextNode;
    case 'SoftBreak':
      return { type: NodeType.Text, value: ' ' } as TextNode;
    case 'LineBreak':
      return { type: NodeType.LineBreak } as LineBreakNode;
    case 'Emph': {
      const children = (inline.c as PandocInline[]).map(pandocToInline).filter((x): x is InlineNode => x !== null);
      return { type: NodeType.Emphasis, children } as EmphasisNode;
    }
    case 'Strong': {
      const children = (inline.c as PandocInline[]).map(pandocToInline).filter((x): x is InlineNode => x !== null);
      return { type: NodeType.Strong, children } as StrongNode;
    }
    case 'Code': {
      const c = inline.c as [unknown, string];
      return { type: NodeType.InlineCode, value: c[1] } as InlineCodeNode;
    }
    case 'Link': {
      const c = inline.c as [unknown, PandocInline[], [string, string]];
      return {
        type: NodeType.Link,
        url: c[2][0],
        title: c[2][1] || null,
        children: c[1].map(pandocToInline).filter((x): x is InlineNode => x !== null),
      } as LinkNode;
    }
    case 'Image': {
      const c = inline.c as [unknown, PandocInline[], [string, string]];
      const altText = c[1].map(i => (i.t === 'Str' ? i.c : '')).join('');
      return {
        type: NodeType.Image,
        url: c[2][0],
        alt: altText as string,
        title: (c[2][1] || null) as string | null,
      } as ImageNode;
    }
    default:
      return null;
  }
}

//  Utility

function isBlockNode(node: AstNode): boolean {
  return [
    NodeType.Heading, NodeType.Paragraph, NodeType.Blockquote,
    NodeType.CodeBlock, NodeType.HorizontalRule, NodeType.List,
    NodeType.Table,
  ].includes(node.type);
}
