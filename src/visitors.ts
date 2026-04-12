import {
  AstNode,
  DocumentNode,
  HeadingNode,
  ParagraphNode,
  BlockquoteNode,
  CodeBlockNode,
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
  NodeType,
} from './types';

export type VisitorCallback = (node: AstNode, parent: AstNode | null, index: number) => void | boolean;

export interface NodeVisitors {
  document?: (node: DocumentNode) => void | boolean;
  heading?: (node: HeadingNode) => void | boolean;
  paragraph?: (node: ParagraphNode) => void | boolean;
  blockquote?: (node: BlockquoteNode) => void | boolean;
  codeBlock?: (node: CodeBlockNode) => void | boolean;
  list?: (node: ListNode) => void | boolean;
  listItem?: (node: ListItemNode) => void | boolean;
  table?: (node: TableNode) => void | boolean;
  tableRow?: (node: TableRowNode) => void | boolean;
  tableCell?: (node: TableCellNode) => void | boolean;
  text?: (node: TextNode) => void | boolean;
  emphasis?: (node: EmphasisNode) => void | boolean;
  strong?: (node: StrongNode) => void | boolean;
  strikethrough?: (node: StrikethroughNode) => void | boolean;
  inlineCode?: (node: InlineCodeNode) => void | boolean;
  link?: (node: LinkNode) => void | boolean;
  image?: (node: ImageNode) => void | boolean;
}

// Depth-first walk. Return false from callback to skip children.
export function walk(node: AstNode, callback: VisitorCallback, parent: AstNode | null = null, index: number = 0): void {
  const shouldContinue = callback(node, parent, index);
  if (shouldContinue === false) return;

  const children = getChildren(node);
  for (let i = 0; i < children.length; i++) {
    walk(children[i], callback, node, i);
  }
}

// Type-dispatched visitor — each callback only fires for its node type.
export function visit(node: AstNode, visitors: NodeVisitors): void {
  walk(node, (currentNode) => {
    const visitor = getVisitorForType(currentNode.type, visitors);
    if (visitor) {
      return visitor(currentNode as any);
    }
    return undefined;
  });
}

export type TransformCallback = (node: AstNode, parent: AstNode | null) => AstNode | null;

export function cloneNode<T extends AstNode>(node: T): T {
  const clone = { ...node };
  const children = getChildren(clone);

  if (children.length > 0) {
    const clonedChildren = children.map(child => cloneNode(child));
    setChildren(clone, clonedChildren);
  }

  return clone;
}

// Return a new node to replace, same node to keep, or null to remove.
// Original tree is not mutated.
export function transform(node: AstNode, callback: TransformCallback, parent: AstNode | null = null): AstNode | null {
  const result = callback(node, parent);
  if (result === null) return null;

  const children = getChildren(result);
  if (children.length > 0) {
    const transformedChildren = children
      .map(child => transform(child, callback, result))
      .filter((child): child is AstNode => child !== null);
    setChildren(result, transformedChildren);
  }

  return result;
}

export function removeNodesByType(root: AstNode, type: NodeType): AstNode | null {
  return transform(cloneNode(root), (node) => {
    if (node.type === type) return null;
    return node;
  });
}

export function replaceNodesByType(
  root: AstNode,
  type: NodeType,
  replacer: (node: AstNode) => AstNode
): AstNode {
  const result = transform(cloneNode(root), (node) => {
    if (node.type === type) return replacer(node);
    return node;
  });
  return result || root;
}

export function collectNodesByType<T extends AstNode>(root: AstNode, type: NodeType): T[] {
  const collected: T[] = [];
  walk(root, (node) => {
    if (node.type === type) {
      collected.push(node as T);
    }
  });
  return collected;
}

// Pulls all raw text out of any subtree (ignores formatting).
export function extractText(node: AstNode): string {
  const parts: string[] = [];

  walk(node, (currentNode) => {
    if (currentNode.type === NodeType.Text) {
      parts.push((currentNode as TextNode).value);
    } else if (currentNode.type === NodeType.InlineCode) {
      parts.push((currentNode as InlineCodeNode).value);
    } else if (currentNode.type === NodeType.CodeBlock) {
      parts.push((currentNode as CodeBlockNode).value);
    } else if (currentNode.type === NodeType.LineBreak) {
      parts.push('\n');
    }
  });

  return parts.join('');
}

export function countNodes(root: AstNode): number {
  let count = 0;
  walk(root, () => { count++; });
  return count;
}

export function maxDepth(root: AstNode, currentDepth: number = 0): number {
  const children = getChildren(root);
  if (children.length === 0) return currentDepth;

  let max = currentDepth;
  for (const child of children) {
    const childDepth = maxDepth(child, currentDepth + 1);
    if (childDepth > max) max = childDepth;
  }
  return max;
}

export interface AstStats {
  totalNodes: number;
  maxDepth: number;
  nodeTypeCounts: Record<string, number>;
  wordCount: number;
  linkCount: number;
  imageCount: number;
  codeBlockCount: number;
  headingCount: number;
}

export function getAstStats(root: AstNode): AstStats {
  const nodeTypeCounts: Record<string, number> = {};
  let totalNodes = 0;

  walk(root, (node) => {
    totalNodes++;
    nodeTypeCounts[node.type] = (nodeTypeCounts[node.type] || 0) + 1;
  });

  const text = extractText(root);
  const wordCount = text.split(/\s+/).filter(w => w.length > 0).length;

  return {
    totalNodes,
    maxDepth: maxDepth(root),
    nodeTypeCounts,
    wordCount,
    linkCount: nodeTypeCounts[NodeType.Link] || 0,
    imageCount: nodeTypeCounts[NodeType.Image] || 0,
    codeBlockCount: nodeTypeCounts[NodeType.CodeBlock] || 0,
    headingCount: nodeTypeCounts[NodeType.Heading] || 0,
  };
}

function getChildren(node: AstNode): AstNode[] {
  if ('children' in node && Array.isArray((node as any).children)) {
    return (node as any).children;
  }
  if ('rows' in node && Array.isArray((node as any).rows)) {
    const tableNode = node as TableNode;
    return [...tableNode.headers, ...tableNode.rows];
  }
  return [];
}

function setChildren(node: AstNode, children: AstNode[]): void {
  if ('children' in node) {
    (node as any).children = children;
  }
}

function getVisitorForType(type: NodeType, visitors: NodeVisitors): ((node: any) => void | boolean) | undefined {
  const visitorMap: Record<string, keyof NodeVisitors> = {
    [NodeType.Document]: 'document',
    [NodeType.Heading]: 'heading',
    [NodeType.Paragraph]: 'paragraph',
    [NodeType.Blockquote]: 'blockquote',
    [NodeType.CodeBlock]: 'codeBlock',
    [NodeType.List]: 'list',
    [NodeType.ListItem]: 'listItem',
    [NodeType.Table]: 'table',
    [NodeType.TableRow]: 'tableRow',
    [NodeType.TableCell]: 'tableCell',
    [NodeType.Text]: 'text',
    [NodeType.Emphasis]: 'emphasis',
    [NodeType.Strong]: 'strong',
    [NodeType.Strikethrough]: 'strikethrough',
    [NodeType.InlineCode]: 'inlineCode',
    [NodeType.Link]: 'link',
    [NodeType.Image]: 'image',
  };

  const key = visitorMap[type];
  return key ? visitors[key] as any : undefined;
}
