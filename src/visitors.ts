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
  BlockNode,
  InlineNode,
} from './types';

export type VisitorCallback = (node: AstNode, parent: AstNode | null, index: number) => void | boolean;

export type FoldCallback<T> = (node: AstNode, childResults: T[], parent: AstNode | null) => T;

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

// Breadth-first walk (level-order traversal).
export function breadthFirstWalk(root: AstNode, callback: VisitorCallback): void {
  const queue: Array<{ node: AstNode; parent: AstNode | null; index: number }> = [
    { node: root, parent: null, index: 0 },
  ];

  while (queue.length > 0) {
    const { node, parent, index } = queue.shift()!;
    const shouldContinue = callback(node, parent, index);
    if (shouldContinue === false) continue;

    const children = getChildren(node);
    for (let i = 0; i < children.length; i++) {
      queue.push({ node: children[i], parent: node, index: i });
    }
  }
}

// Type-dispatched visitor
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

// New utilities
export function mapTree(
  root: AstNode,
  mapper: (node: AstNode, depth: number) => AstNode | null,
  depth: number = 0,
): AstNode | null {
  const mapped = mapper(root, depth);
  if (mapped === null) return null;

  const children = getChildren(mapped);
  if (children.length === 0) return mapped;

  const clone = { ...mapped };
  const mappedChildren = children
    .map(child => mapTree(child, mapper, depth + 1))
    .filter((c): c is AstNode => c !== null);
  setChildren(clone, mappedChildren);
  return clone;
}

export function filterTree(
  root: AstNode,
  predicate: (node: AstNode) => boolean,
): AstNode | null {
  const children = getChildren(root);

  if (children.length === 0) {
    return predicate(root) ? cloneNode(root) : null;
  }

  const filteredChildren = children
    .map(child => filterTree(child, predicate))
    .filter((c): c is AstNode => c !== null);

  if (filteredChildren.length === 0 && !predicate(root)) return null;

  const clone = { ...root };
  setChildren(clone, filteredChildren);
  return clone;
}


export function foldTree<T>(root: AstNode, callback: FoldCallback<T>, parent: AstNode | null = null): T {
  const children = getChildren(root);
  const childResults = children.map(child => foldTree(child, callback, root));
  return callback(root, childResults, parent);
}

export function findNode(
  root: AstNode,
  predicate: (node: AstNode) => boolean,
): AstNode | null {
  let found: AstNode | null = null;

  walk(root, (node) => {
    if (found !== null) return false; // stop traversal
    if (predicate(node)) {
      found = node;
      return false;
    }
    return undefined;
  });

  return found;
}

//Find all nodes matching a predicate.
 
export function findAllNodes(
  root: AstNode,
  predicate: (node: AstNode) => boolean,
): AstNode[] {
  const results: AstNode[] = [];
  walk(root, (node) => {
    if (predicate(node)) results.push(node);
  });
  return results;
}

export function replaceNode(
  root: AstNode,
  target: AstNode,
  replacement: AstNode,
): AstNode {
  const result = transform(cloneNode(root), (node) => {
    if (JSON.stringify(node) === JSON.stringify(target)) {
      return replacement;
    }
    return node;
  });
  return result ?? root;
}

export function selectByPath(
  root: AstNode,
  path: Array<{ type: NodeType; index: number }>,
): AstNode | null {
  let current: AstNode = root;

  for (const step of path) {
    const children = getChildren(current);
    const matching = children.filter(c => c.type === step.type);
    const next = matching[step.index];
    if (!next) return null;
    current = next;
  }

  return current;
}

export function getLeaves(root: AstNode): AstNode[] {
  const leaves: AstNode[] = [];
  walk(root, (node) => {
    if (getChildren(node).length === 0) {
      leaves.push(node);
    }
  });
  return leaves;
}

export function getPathToNode(root: AstNode, target: AstNode): AstNode[] | null {
  const targetStr = JSON.stringify(target);

  function dfs(node: AstNode, path: AstNode[]): AstNode[] | null {
    const currentPath = [...path, node];
    if (JSON.stringify(node) === targetStr) return currentPath;

    for (const child of getChildren(node)) {
      const result = dfs(child, currentPath);
      if (result) return result;
    }
    return null;
  }

  return dfs(root, []);
}

//Flatten the tree into a list of nodes in depth-first order.
export function flattenTree(root: AstNode): AstNode[] {
  const nodes: AstNode[] = [];
  walk(root, (node) => { nodes.push(node); });
  return nodes;
}

//Check whether a node contains any descendant of a given type.
export function containsNodeType(root: AstNode, type: NodeType): boolean {
  let found = false;
  walk(root, (node) => {
    if (node.type === type) {
      found = true;
      return false; // stop
    }
    return undefined;
  });
  return found;
}

//Split a document at a heading of the given level.
export function splitAtHeadings(doc: DocumentNode, level: 1 | 2 | 3 | 4 | 5 | 6 = 2): DocumentNode[] {
  const sections: DocumentNode[] = [];
  let current: BlockNode[] = [];

  for (const block of doc.children) {
    if (block.type === NodeType.Heading && (block as HeadingNode).level <= level) {
      if (current.length > 0) {
        sections.push({ type: NodeType.Document, children: current });
      }
      current = [block];
    } else {
      current.push(block);
    }
  }

  if (current.length > 0) {
    sections.push({ type: NodeType.Document, children: current });
  }

  return sections;
}

//Merge multiple DocumentNodes into a single document.
export function mergeDocuments(...docs: DocumentNode[]): DocumentNode {
  return {
    type: NodeType.Document,
    children: docs.flatMap(d => d.children),
  };
}

//Extract all code blocks from a document, optionally filtering by language.
export function extractCodeBlocks(
  root: AstNode,
  language?: string,
): CodeBlockNode[] {
  const blocks = collectNodesByType<CodeBlockNode>(root, NodeType.CodeBlock);
  if (language) {
    return blocks.filter(b => b.language === language);
  }
  return blocks;
}

//Extract all links from a document.
export function extractLinks(root: AstNode): LinkNode[] {
  return collectNodesByType<LinkNode>(root, NodeType.Link);
}

//Extract all images from a document.
export function extractImages(root: AstNode): ImageNode[] {
  return collectNodesByType<ImageNode>(root, NodeType.Image);
}

//Reorder children of a list node.
export function reorderListItems(
  list: ListNode,
  comparator: (a: ListItemNode, b: ListItemNode) => number,
): ListNode {
  return {
    ...list,
    children: [...list.children].sort(comparator),
  };
}

// Internal Helpers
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
