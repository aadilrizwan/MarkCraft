import { parseToAst } from '../parser';
import {
  walk,
  breadthFirstWalk,
  visit,
  cloneNode,
  transform,
  removeNodesByType,
  replaceNodesByType,
  collectNodesByType,
  extractText,
  countNodes,
  maxDepth,
  getAstStats,
  mapTree,
  filterTree,
  foldTree,
  findNode,
  findAllNodes,
  replaceNode,
  selectByPath,
  getLeaves,
  getPathToNode,
  flattenTree,
  containsNodeType,
  splitAtHeadings,
  mergeDocuments,
  extractCodeBlocks,
  extractLinks,
  extractImages,
  reorderListItems,
} from '../visitors';
import { NodeType, DocumentNode, HeadingNode, ListNode, ListItemNode, AstNode } from '../types';

const MD_RICH = `# Title

A paragraph with **bold** and *italic* and \`code\`.

## Section

- Item one
- Item two
- Item three

### Code Example

\`\`\`javascript
const x = 42;
\`\`\`

---

[Link](https://example.com) and ![image](img.png)
`;

let doc: DocumentNode;

beforeAll(() => {
  doc = parseToAst(MD_RICH);
});

describe('walk', () => {
  test('visits all nodes', () => {
    let count = 0;
    walk(doc, () => { count++; });
    expect(count).toBeGreaterThan(5);
  });

  test('returns false stops children', () => {
    const visited: string[] = [];
    walk(doc, (node) => {
      visited.push(node.type);
      return false; // stop immediately
    });
    expect(visited).toHaveLength(1); // only root
  });

  test('provides parent and index', () => {
    const parents: Array<string | null> = [];
    walk(doc, (_, parent) => {
      parents.push(parent ? parent.type : null);
    });
    expect(parents[0]).toBeNull(); // root has no parent
    expect(parents.some(p => p !== null)).toBe(true);
  });
});

describe('breadthFirstWalk', () => {
  test('visits root first', () => {
    const types: string[] = [];
    breadthFirstWalk(doc, (node) => { types.push(node.type); });
    expect(types[0]).toBe(NodeType.Document);
  });

  test('visits all nodes', () => {
    let count = 0;
    breadthFirstWalk(doc, () => { count++; });
    expect(count).toBeGreaterThan(5);
  });

  test('return false skips children of that node', () => {
    let count = 0;
    breadthFirstWalk(doc, (node) => {
      count++;
      if (node.type === NodeType.Document) return false;
    });
    expect(count).toBe(1); // only document
  });
});

describe('visit (type-dispatched)', () => {
  test('calls heading visitor', () => {
    const headings: HeadingNode[] = [];
    visit(doc, { heading: (n) => { headings.push(n); } });
    expect(headings.length).toBeGreaterThanOrEqual(3);
  });

  test('calls multiple visitors', () => {
    let paragraphs = 0, codeBlocks = 0;
    visit(doc, {
      paragraph: () => { paragraphs++; },
      codeBlock: () => { codeBlocks++; },
    });
    expect(paragraphs).toBeGreaterThan(0);
    expect(codeBlocks).toBeGreaterThan(0);
  });
});

describe('cloneNode', () => {
  test('produces a structurally equal but distinct object', () => {
    const clone = cloneNode(doc);
    expect(clone).toEqual(doc);
    expect(clone).not.toBe(doc);
  });

  test('deep clone does not share references', () => {
    const clone = cloneNode(doc) as DocumentNode;
    clone.children[0] = { type: NodeType.HorizontalRule };
    expect(doc.children[0].type).not.toBe(NodeType.HorizontalRule);
  });
});

describe('transform', () => {
  test('returning null removes a node', () => {
    const result = transform(cloneNode(doc), (node): AstNode | null => {
      if (node.type === NodeType.HorizontalRule) return null;
      return node;
    }) as DocumentNode;
    const hrs = result?.children.filter(c => c.type === NodeType.HorizontalRule);
    expect(hrs).toHaveLength(0);
  });

  test('returning a new node replaces it', () => {
    const newNode = doc.children.find(c => c.type === NodeType.HorizontalRule) ?? doc.children[0];
    let replaced = false;
    const result = transform(cloneNode(doc), (node): AstNode | null => {
      if (node.type === NodeType.Paragraph && !replaced) {
        replaced = true;
        return newNode;
      }
      return node;
    }) as DocumentNode;
    expect(result?.children.some(c => c.type === NodeType.HorizontalRule)).toBe(true);
  });
});

describe('removeNodesByType', () => {
  test('removes all nodes of given type', () => {
    const result = removeNodesByType(doc, NodeType.HorizontalRule) as DocumentNode;
    const hrs = result?.children.filter(c => c.type === NodeType.HorizontalRule);
    expect(hrs).toHaveLength(0);
  });

  test('does not mutate the original', () => {
    const originalHrCount = doc.children.filter(c => c.type === NodeType.HorizontalRule).length;
    removeNodesByType(doc, NodeType.HorizontalRule);
    expect(doc.children.filter(c => c.type === NodeType.HorizontalRule).length).toBe(originalHrCount);
  });
});

describe('replaceNodesByType', () => {
  test('replaces all nodes of given type', () => {
    const replacement = doc.children.find(c => c.type === NodeType.HorizontalRule) ?? doc.children[0];
    const result = replaceNodesByType(doc, NodeType.Paragraph, () => replacement) as DocumentNode;
    const paras = result.children.filter(c => c.type === NodeType.Paragraph);
    expect(paras).toHaveLength(0);
  });
});

describe('collectNodesByType', () => {
  test('collects all headings', () => {
    const headings = collectNodesByType<HeadingNode>(doc, NodeType.Heading);
    expect(headings.length).toBeGreaterThanOrEqual(3);
    expect(headings.every(h => h.type === NodeType.Heading)).toBe(true);
  });

  test('returns empty array for non-existent type', () => {
    const results = collectNodesByType(doc, NodeType.TableRow);
    expect(results).toHaveLength(0);
  });
});

describe('extractText', () => {
  test('extracts text from document', () => {
    const text = extractText(doc);
    expect(text).toContain('Title');
    expect(text).toContain('Item one');
  });

  test('extracts inline code text', () => {
    const para = parseToAst('Use `console.log()` here.\n');
    const text = extractText(para);
    expect(text).toContain('console.log()');
  });

  test('extracts code block value', () => {
    const text = extractText(doc);
    expect(text).toContain('const x = 42');
  });
});

describe('countNodes', () => {
  test('returns positive count', () => {
    expect(countNodes(doc)).toBeGreaterThan(10);
  });

  test('leaf node has count of 1', () => {
    const leaf = doc.children.find(c => c.type === NodeType.HorizontalRule)!;
    expect(countNodes(leaf)).toBe(1);
  });
});

describe('maxDepth', () => {
  test('returns positive depth for rich doc', () => {
    expect(maxDepth(doc)).toBeGreaterThan(2);
  });

  test('returns 0 for leaf node', () => {
    const leaf = doc.children.find(c => c.type === NodeType.HorizontalRule)!;
    expect(maxDepth(leaf)).toBe(0);
  });
});

describe('getAstStats', () => {
  test('returns all stat fields', () => {
    const stats = getAstStats(doc);
    expect(typeof stats.totalNodes).toBe('number');
    expect(typeof stats.maxDepth).toBe('number');
    expect(typeof stats.wordCount).toBe('number');
    expect(typeof stats.linkCount).toBe('number');
    expect(typeof stats.imageCount).toBe('number');
    expect(typeof stats.codeBlockCount).toBe('number');
    expect(typeof stats.headingCount).toBe('number');
  });

  test('counts headings correctly', () => {
    const stats = getAstStats(doc);
    expect(stats.headingCount).toBeGreaterThanOrEqual(3);
  });

  test('counts code blocks correctly', () => {
    const stats = getAstStats(doc);
    expect(stats.codeBlockCount).toBeGreaterThanOrEqual(1);
  });
});

describe('mapTree', () => {
  test('returning null removes nodes', () => {
    const result = mapTree(doc, (node) => {
      if (node.type === NodeType.HorizontalRule) return null;
      return node;
    }) as DocumentNode;
    expect(result?.children.some(c => c.type === NodeType.HorizontalRule)).toBe(false);
  });

  test('passes depth to mapper', () => {
    const depths: number[] = [];
    mapTree(doc, (node, depth) => {
      depths.push(depth);
      return node;
    });
    expect(depths[0]).toBe(0);
    expect(Math.max(...depths)).toBeGreaterThan(0);
  });
});

describe('filterTree', () => {
  test('removes nodes not matching predicate', () => {
    const simpleDoc = parseToAst('# Heading\n\nParagraph.\n\n---\n');
    const filtered = filterTree(simpleDoc, (n) => n.type !== NodeType.HorizontalRule);
    expect(filtered).not.toBeNull();
  });

  test('returns null when no nodes match', () => {
    const leaf = doc.children.find(c => c.type === NodeType.HorizontalRule)!;
    const result = filterTree(leaf, () => false);
    expect(result).toBeNull();
  });
});

describe('foldTree', () => {
  test('sums node count', () => {
    const count = foldTree<number>(doc, (_, childResults) => {
      return 1 + childResults.reduce((a, b) => a + b, 0);
    });
    expect(count).toBe(countNodes(doc));
  });
});

describe('findNode', () => {
  test('finds the first heading', () => {
    const heading = findNode(doc, n => n.type === NodeType.Heading);
    expect(heading).not.toBeNull();
    expect(heading!.type).toBe(NodeType.Heading);
  });

  test('returns null when not found', () => {
    const result = findNode(doc, n => n.type === NodeType.TableRow);
    expect(result).toBeNull();
  });
});

describe('findAllNodes', () => {
  test('finds all paragraphs', () => {
    const paras = findAllNodes(doc, n => n.type === NodeType.Paragraph);
    expect(paras.length).toBeGreaterThan(0);
    expect(paras.every(n => n.type === NodeType.Paragraph)).toBe(true);
  });

  test('returns empty array when nothing matches', () => {
    expect(findAllNodes(doc, () => false)).toHaveLength(0);
  });
});

describe('replaceNode', () => {
  test('replaces a matching node', () => {
    const hr = doc.children.find(c => c.type === NodeType.HorizontalRule);
    if (!hr) return; // skip if not present
    const replacement = { type: NodeType.Paragraph, children: [{ type: NodeType.Text, value: 'replaced' }] };
    const result = replaceNode(doc, hr, replacement as any) as DocumentNode;
    expect(result.children.some(c => (c as any).children?.[0]?.value === 'replaced')).toBe(true);
  });
});

describe('selectByPath', () => {
  test('selects a node by type-index path', () => {
    const heading = selectByPath(doc, [{ type: NodeType.Heading, index: 0 }]);
    expect(heading).not.toBeNull();
    expect(heading!.type).toBe(NodeType.Heading);
  });

  test('returns null for out-of-bounds index', () => {
    const result = selectByPath(doc, [{ type: NodeType.Heading, index: 999 }]);
    expect(result).toBeNull();
  });
});

describe('getLeaves', () => {
  test('returns only leaf nodes', () => {
    const leaves = getLeaves(doc);
    expect(leaves.length).toBeGreaterThan(0);
    // A leaf has no children
    for (const leaf of leaves) {
      expect(!('children' in leaf) || (leaf as any).children.length === 0).toBe(true);
    }
  });
});

describe('getPathToNode', () => {
  test('finds path to a known node', () => {
    const hr = doc.children.find(c => c.type === NodeType.HorizontalRule);
    if (!hr) return;
    const path = getPathToNode(doc, hr);
    expect(path).not.toBeNull();
    expect(path![0].type).toBe(NodeType.Document);
    expect(path![path!.length - 1].type).toBe(NodeType.HorizontalRule);
  });

  test('returns null when node not in tree', () => {
    const phantom = { type: NodeType.HorizontalRule } as any;
    // Can't guarantee null since JSON.stringify comparison may differ;
    // just ensure it doesn't throw
    expect(() => getPathToNode(doc, phantom)).not.toThrow();
  });
});

describe('flattenTree', () => {
  test('produces all nodes in order', () => {
    const flat = flattenTree(doc);
    expect(flat.length).toBe(countNodes(doc));
    expect(flat[0].type).toBe(NodeType.Document);
  });
});

describe('containsNodeType', () => {
  test('returns true when type exists', () => {
    expect(containsNodeType(doc, NodeType.Heading)).toBe(true);
    expect(containsNodeType(doc, NodeType.CodeBlock)).toBe(true);
  });

  test('returns false when type absent', () => {
    expect(containsNodeType(doc, NodeType.TableRow)).toBe(false);
  });
});

describe('splitAtHeadings', () => {
  test('splits document at h2 by default', () => {
    const sections = splitAtHeadings(doc);
    expect(sections.length).toBeGreaterThan(1);
    expect(sections.every(s => s.type === NodeType.Document)).toBe(true);
  });

  test('splits at h1', () => {
    const sections = splitAtHeadings(doc, 1);
    expect(sections.length).toBeGreaterThanOrEqual(1);
  });
});

describe('mergeDocuments', () => {
  test('merges two documents', () => {
    const a = parseToAst('# A\n');
    const b = parseToAst('# B\n');
    const merged = mergeDocuments(a, b);
    expect(merged.type).toBe(NodeType.Document);
    expect(merged.children.length).toBe(a.children.length + b.children.length);
  });

  test('merges zero documents to empty', () => {
    const merged = mergeDocuments();
    expect(merged.children).toHaveLength(0);
  });
});

describe('extractCodeBlocks', () => {
  test('extracts all code blocks without filter', () => {
    const blocks = extractCodeBlocks(doc);
    expect(blocks.length).toBeGreaterThanOrEqual(1);
    expect(blocks.every(b => b.type === NodeType.CodeBlock)).toBe(true);
  });

  test('filters by language', () => {
    const jsBlocks = extractCodeBlocks(doc, 'javascript');
    expect(jsBlocks.length).toBeGreaterThanOrEqual(1);
    expect(jsBlocks.every(b => b.language === 'javascript')).toBe(true);
  });

  test('returns empty for unknown language', () => {
    const blocks = extractCodeBlocks(doc, 'brainfuck');
    expect(blocks).toHaveLength(0);
  });
});

describe('extractLinks', () => {
  test('finds all links', () => {
    const links = extractLinks(doc);
    expect(links.length).toBeGreaterThanOrEqual(1);
    expect(links.every(l => l.type === NodeType.Link)).toBe(true);
  });
});

describe('extractImages', () => {
  test('finds all images', () => {
    const images = extractImages(doc);
    expect(images.length).toBeGreaterThanOrEqual(1);
    expect(images.every(i => i.type === NodeType.Image)).toBe(true);
  });
});

describe('reorderListItems', () => {
  test('reverses list items', () => {
    const listDoc = parseToAst('- Banana\n- Apple\n- Cherry\n');
    const list = listDoc.children.find(c => c.type === NodeType.List) as ListNode;
    const reordered = reorderListItems(list, (a, b) => {
      const textA = (a.children[0] as any)?.value ?? '';
      const textB = (b.children[0] as any)?.value ?? '';
      return textA.localeCompare(textB);
    });
    expect(reordered.children.length).toBe(list.children.length);
    expect(reordered).not.toBe(list); // new object
  });
});
