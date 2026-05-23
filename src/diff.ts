import { parseToAst } from './parser';
import { formatMarkdown } from './formatter';
import { extractText, cloneNode } from './visitors';
import {
  DocumentNode,
  BlockNode,
  NodeType,
  HeadingNode,
  ParagraphNode,
  CodeBlockNode,
  ListNode,
  TableNode,
} from './types';

//  Public Types 

export type DiffType = 'equal' | 'insert' | 'delete' | 'modify';

export interface DiffChunk {
  type: DiffType;
  beforeIndex?: number;
  afterIndex?: number;
  beforeNode?: BlockNode;
  afterNode?: BlockNode;
  label: string;
  changes?: FieldChange[];
}

export interface FieldChange {
  field: string;
  before: string;
  after: string;
}

export interface MarkdownDiff {
  chunks: DiffChunk[];
  insertions: number;
  deletions: number;
  modifications: number;
  unchanged: number;
  totalBefore: number;
  totalAfter: number;
  similarity: number; // 0–1
}

export interface MarkdownPatch {
  chunks: DiffChunk[];
  beforeHash: string;
}

export interface DiffOptions {
  ignoreWhitespace?: boolean;
  trackHeadingLevelChanges?: boolean;
  trackListOrderChanges?: boolean;
  format?: 'unified' | 'side-by-side' | 'summary';
  colorize?: boolean;
}

const DEFAULT_DIFF_OPTIONS: Required<DiffOptions> = {
  ignoreWhitespace: false,
  trackHeadingLevelChanges: true,
  trackListOrderChanges: false,
  format: 'unified',
  colorize: false,
};

//  Core Diff Algorithm

// Compare two Markdown strings and return a structural diff.

export function diffMarkdown(
  before: string,
  after: string,
  options?: DiffOptions,
): MarkdownDiff {
  const opts = { ...DEFAULT_DIFF_OPTIONS, ...options };
  const beforeAst = parseToAst(before);
  const afterAst = parseToAst(after);

  const chunks = diffBlockLists(beforeAst.children, afterAst.children, opts);

  const insertions = chunks.filter(c => c.type === 'insert').length;
  const deletions = chunks.filter(c => c.type === 'delete').length;
  const modifications = chunks.filter(c => c.type === 'modify').length;
  const unchanged = chunks.filter(c => c.type === 'equal').length;

  const totalBefore = beforeAst.children.length;
  const totalAfter = afterAst.children.length;
  const maxLen = Math.max(totalBefore, totalAfter, 1);
  const similarity = unchanged / maxLen;

  return {
    chunks,
    insertions,
    deletions,
    modifications,
    unchanged,
    totalBefore,
    totalAfter,
    similarity,
  };
}

// Diff two ASTs and return raw chunk list.
export function diffAst(
  before: DocumentNode,
  after: DocumentNode,
): DiffChunk[] {
  return diffBlockLists(before.children, after.children, DEFAULT_DIFF_OPTIONS);
}

// Apply a patch to an AST and return the mutated document.
export function patchAst(
  ast: DocumentNode,
  chunks: DiffChunk[],
): DocumentNode {
  const result = cloneNode(ast) as DocumentNode;
  const blocks: BlockNode[] = [];

  // Reconstruct blocks in order from the patch
  for (const chunk of chunks) {
    switch (chunk.type) {
      case 'equal':
        if (chunk.beforeNode) blocks.push(cloneNode(chunk.beforeNode));
        break;
      case 'insert':
        if (chunk.afterNode) blocks.push(cloneNode(chunk.afterNode));
        break;
      case 'delete':
        // Skip deleted nodes
        break;
      case 'modify':
        if (chunk.afterNode) blocks.push(cloneNode(chunk.afterNode));
        break;
    }
  }

  result.children = blocks;
  return result;
}

// Apply a patch to a Markdown string and return the resulting Markdown.
export function applyPatch(original: string, patch: MarkdownPatch): string {
  const ast = parseToAst(original);
  const patched = patchAst(ast, patch.chunks);
  return formatMarkdown(patched);
}

// Diff Formatter

// Render a MarkdownDiff as a human-readable string.
export function formatDiff(diff: MarkdownDiff, options?: DiffOptions): string {
  const opts = { ...DEFAULT_DIFF_OPTIONS, ...options };

  switch (opts.format) {
    case 'summary':
      return formatSummary(diff, opts);
    case 'side-by-side':
      return formatSideBySide(diff, opts);
    default:
      return formatUnified(diff, opts);
  }
}

function formatUnified(diff: MarkdownDiff, opts: Required<DiffOptions>): string {
  const lines: string[] = [];

  lines.push(`--- before (${diff.totalBefore} blocks)`);
  lines.push(`+++ after  (${diff.totalAfter} blocks)`);
  lines.push(`@@ similarity: ${(diff.similarity * 100).toFixed(1)}% @@`);
  lines.push('');

  for (const chunk of diff.chunks) {
    const nodeText = chunk.afterNode
      ? formatBlockSummary(chunk.afterNode)
      : chunk.beforeNode
        ? formatBlockSummary(chunk.beforeNode)
        : '(empty)';

    switch (chunk.type) {
      case 'equal':
        lines.push(`  ${chunk.label}`);
        break;
      case 'insert':
        lines.push(opts.colorize
          ? `\x1b[32m+ ${chunk.label}\x1b[0m`
          : `+ ${chunk.label}`);
        if (chunk.afterNode) {
          lines.push(opts.colorize
            ? `\x1b[32m  ${nodeText}\x1b[0m`
            : `  ${nodeText}`);
        }
        break;
      case 'delete':
        lines.push(opts.colorize
          ? `\x1b[31m- ${chunk.label}\x1b[0m`
          : `- ${chunk.label}`);
        if (chunk.beforeNode) {
          lines.push(opts.colorize
            ? `\x1b[31m  ${nodeText}\x1b[0m`
            : `  ${nodeText}`);
        }
        break;
      case 'modify':
        lines.push(opts.colorize
          ? `\x1b[33m~ ${chunk.label}\x1b[0m`
          : `~ ${chunk.label}`);
        if (chunk.changes) {
          for (const change of chunk.changes) {
            lines.push(opts.colorize
              ? `\x1b[31m  - ${change.field}: ${change.before}\x1b[0m`
              : `  - ${change.field}: ${change.before}`);
            lines.push(opts.colorize
              ? `\x1b[32m  + ${change.field}: ${change.after}\x1b[0m`
              : `  + ${change.field}: ${change.after}`);
          }
        }
        break;
    }
  }

  lines.push('');
  lines.push(formatSummary(diff, opts));
  return lines.join('\n');
}

function formatSideBySide(diff: MarkdownDiff, _opts: Required<DiffOptions>): string {
  const COL = 45;
  const lines: string[] = [];

  lines.push('BEFORE'.padEnd(COL) + ' │ ' + 'AFTER');
  lines.push('─'.repeat(COL) + '─┼─' + '─'.repeat(COL));

  for (const chunk of diff.chunks) {
    const leftText = chunk.beforeNode
      ? truncate(formatBlockSummary(chunk.beforeNode), COL - 3)
      : '';
    const rightText = chunk.afterNode
      ? truncate(formatBlockSummary(chunk.afterNode), COL - 3)
      : '';

    let prefix = ' ';
    if (chunk.type === 'insert') prefix = '+';
    if (chunk.type === 'delete') prefix = '-';
    if (chunk.type === 'modify') prefix = '~';

    lines.push(`${prefix} ${leftText.padEnd(COL - 2)} │ ${prefix} ${rightText}`);
  }

  return lines.join('\n');
}

function formatSummary(diff: MarkdownDiff, _opts: Required<DiffOptions>): string {
  return [
    `Diff summary: ${diff.totalBefore} → ${diff.totalAfter} blocks`,
    `  ${diff.insertions} insertion(s), ${diff.deletions} deletion(s), ` +
      `${diff.modifications} modification(s), ${diff.unchanged} unchanged`,
    `  Similarity: ${(diff.similarity * 100).toFixed(1)}%`,
  ].join('\n');
}

//  Internal Block Differ 
function diffBlockLists(
  before: BlockNode[],
  after: BlockNode[],
  opts: Required<DiffOptions>,
): DiffChunk[] {
  // Build an LCS (Longest Common Subsequence) matrix keyed by block fingerprint
  const beforeFps = before.map(blockFingerprint);
  const afterFps = after.map(blockFingerprint);

  const lcsMatrix = buildLcsMatrix(beforeFps, afterFps);
  const alignment = traceLcs(lcsMatrix, beforeFps, afterFps);

  const chunks: DiffChunk[] = [];

  for (const pair of alignment) {
    if (pair.bi === -1) {
      // Pure insertion
      chunks.push({
        type: 'insert',
        afterIndex: pair.ai,
        afterNode: after[pair.ai],
        label: `Insert ${blockLabel(after[pair.ai])}`,
      });
    } else if (pair.ai === -1) {
      // Pure deletion
      chunks.push({
        type: 'delete',
        beforeIndex: pair.bi,
        beforeNode: before[pair.bi],
        label: `Delete ${blockLabel(before[pair.bi])}`,
      });
    } else {
      // Both present — check if they're identical or modified
      const bNode = before[pair.bi];
      const aNode = after[pair.ai];
      const changes = detectFieldChanges(bNode, aNode, opts);

      if (changes.length === 0) {
        chunks.push({
          type: 'equal',
          beforeIndex: pair.bi,
          afterIndex: pair.ai,
          beforeNode: bNode,
          afterNode: aNode,
          label: `  ${blockLabel(bNode)}`,
        });
      } else {
        chunks.push({
          type: 'modify',
          beforeIndex: pair.bi,
          afterIndex: pair.ai,
          beforeNode: bNode,
          afterNode: aNode,
          label: `Modify ${blockLabel(bNode)}`,
          changes,
        });
      }
    }
  }

  return chunks;
}

interface LcsPair {
  bi: number; // index in before (-1 = insertion)
  ai: number; // index in after  (-1 = deletion)
}

function buildLcsMatrix(before: string[], after: string[]): number[][] {
  const m = before.length;
  const n = after.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (before[i - 1] === after[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }
  return dp;
}

function traceLcs(
  dp: number[][],
  before: string[],
  after: string[],
): LcsPair[] {
  const result: LcsPair[] = [];
  let i = before.length;
  let j = after.length;

  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && before[i - 1] === after[j - 1]) {
      result.unshift({ bi: i - 1, ai: j - 1 });
      i--;
      j--;
    } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
      result.unshift({ bi: -1, ai: j - 1 });
      j--;
    } else {
      result.unshift({ bi: i - 1, ai: -1 });
      i--;
    }
  }

  return result;
}

//  Fingerprinting & Field Diffing 

function blockFingerprint(node: BlockNode): string {
  switch (node.type) {
    case NodeType.Heading: {
      const h = node as HeadingNode;
      // Use heading level only — text changes will be caught by detectFieldChanges
      return `h${h.level}`;
    }
    case NodeType.Paragraph:
      // All paragraphs share the same fingerprint — LCS aligns them positionally
      return 'p';
    case NodeType.CodeBlock:
      // Use base 'code' only — language/value changes caught by detectFieldChanges
      return 'code';
    case NodeType.List: {
      const l = node as ListNode;
      return `list:${l.ordered ? 'ol' : 'ul'}`;
    }
    case NodeType.Blockquote:
      return 'bq';
    case NodeType.Table:
      return 'table';
    case NodeType.HorizontalRule:
      return 'hr';
    default:
      return `unknown:${(node as BlockNode).type}`;
  }
}

function detectFieldChanges(
  before: BlockNode,
  after: BlockNode,
  opts: Required<DiffOptions>,
): FieldChange[] {
  const changes: FieldChange[] = [];

  if (before.type !== after.type) {
    changes.push({ field: 'type', before: before.type, after: after.type });
    return changes;
  }

  switch (before.type) {
    case NodeType.Heading: {
      const bh = before as HeadingNode;
      const ah = after as HeadingNode;
      const bText = extractText(bh);
      const aText = extractText(ah);
      if (opts.trackHeadingLevelChanges && bh.level !== ah.level) {
        changes.push({ field: 'level', before: String(bh.level), after: String(ah.level) });
      }
      if (normalizeText(bText, opts) !== normalizeText(aText, opts)) {
        changes.push({ field: 'text', before: bText, after: aText });
      }
      break;
    }
    case NodeType.Paragraph: {
      const bText = extractText(before as ParagraphNode);
      const aText = extractText(after as ParagraphNode);
      if (normalizeText(bText, opts) !== normalizeText(aText, opts)) {
        changes.push({ field: 'text', before: truncate(bText, 60), after: truncate(aText, 60) });
      }
      break;
    }
    case NodeType.CodeBlock: {
      const bc = before as CodeBlockNode;
      const ac = after as CodeBlockNode;
      if (bc.language !== ac.language) {
        changes.push({ field: 'language', before: bc.language ?? '', after: ac.language ?? '' });
      }
      if (normalizeText(bc.value, opts) !== normalizeText(ac.value, opts)) {
        changes.push({ field: 'content', before: truncate(bc.value, 60), after: truncate(ac.value, 60) });
      }
      break;
    }
    case NodeType.List: {
      const bl = before as ListNode;
      const al = after as ListNode;
      if (bl.ordered !== al.ordered) {
        changes.push({
          field: 'ordered',
          before: String(bl.ordered),
          after: String(al.ordered),
        });
      }
      if (bl.children.length !== al.children.length) {
        changes.push({
          field: 'itemCount',
          before: String(bl.children.length),
          after: String(al.children.length),
        });
      }
      break;
    }
    case NodeType.Table: {
      const bt = before as TableNode;
      const at = after as TableNode;
      if (bt.headers.length !== at.headers.length) {
        changes.push({
          field: 'columns',
          before: String(bt.headers.length),
          after: String(at.headers.length),
        });
      }
      if (bt.rows.length !== at.rows.length) {
        changes.push({
          field: 'rows',
          before: String(bt.rows.length),
          after: String(at.rows.length),
        });
      }
      break;
    }
  }

  return changes;
}

// Helpers 

function blockLabel(node: BlockNode): string {
  switch (node.type) {
    case NodeType.Heading:
      return `Heading H${(node as HeadingNode).level}: "${truncate(extractText(node), 40)}"`;
    case NodeType.Paragraph:
      return `Paragraph: "${truncate(extractText(node), 40)}"`;
    case NodeType.CodeBlock:
      return `CodeBlock [${(node as CodeBlockNode).language ?? 'none'}]`;
    case NodeType.List:
      return `${(node as ListNode).ordered ? 'Ordered' : 'Unordered'} List (${(node as ListNode).children.length} items)`;
    case NodeType.Blockquote:
      return `Blockquote: "${truncate(extractText(node), 30)}"`;
    case NodeType.Table:
      return `Table (${(node as TableNode).headers.length} cols × ${(node as TableNode).rows.length + 1} rows)`;
    case NodeType.HorizontalRule:
      return 'HorizontalRule';
    default:
      return `Block(${(node as BlockNode).type})`;
  }
}

function formatBlockSummary(node: BlockNode): string {
  return truncate(extractText(node).replace(/\n/g, ' '), 60);
}

function normalizeText(text: string, opts: Required<DiffOptions>): string {
  return opts.ignoreWhitespace ? text.replace(/\s+/g, ' ').trim() : text;
}

function truncate(str: string, maxLen: number): string {
  if (str.length <= maxLen) return str;
  return str.slice(0, maxLen - 3) + '...';
}

export function hashMarkdown(markdown: string): string {
  let hash = 5381;
  for (let i = 0; i < markdown.length; i++) {
    hash = ((hash << 5) + hash) ^ markdown.charCodeAt(i);
    hash = hash >>> 0; // convert to unsigned 32-bit
  }
  return hash.toString(16).padStart(8, '0');
}
