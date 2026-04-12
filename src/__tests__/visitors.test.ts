import { walk, visit, cloneNode, transform, removeNodesByType, collectNodesByType, extractText, countNodes, maxDepth, getAstStats } from '../visitors';
import { NodeType, DocumentNode, HeadingNode, ParagraphNode, TextNode, StrongNode } from '../types';

function makeDoc(...children: any[]): DocumentNode {
  return { type: NodeType.Document, children };
}

function text(value: string): TextNode {
  return { type: NodeType.Text, value };
}

function heading(level: number, ...children: any[]): HeadingNode {
  return { type: NodeType.Heading, level: level as any, children };
}

function paragraph(...children: any[]): ParagraphNode {
  return { type: NodeType.Paragraph, children };
}

describe('AST Visitors', () => {
  describe('walk', () => {
    it('should visit every node', () => {
      const doc = makeDoc(heading(1, text('Title')), paragraph(text('Body')));
      const visited: NodeType[] = [];
      walk(doc, (node) => { visited.push(node.type); });
      expect(visited).toContain(NodeType.Document);
      expect(visited).toContain(NodeType.Heading);
      expect(visited).toContain(NodeType.Paragraph);
      expect(visited).toContain(NodeType.Text);
    });

    it('should skip children when callback returns false', () => {
      const doc = makeDoc(heading(1, text('Title')), paragraph(text('Body')));
      const visited: NodeType[] = [];
      walk(doc, (node) => {
        visited.push(node.type);
        if (node.type === NodeType.Heading) return false;
      });
      // Should visit heading but NOT its text child
      expect(visited).toContain(NodeType.Heading);
      // The heading's text should be skipped, but paragraph's text should be there
      const textCount = visited.filter(t => t === NodeType.Text).length;
      expect(textCount).toBe(1);
    });
  });

  describe('visit', () => {
    it('should call type-specific visitors', () => {
      const doc = makeDoc(heading(1, text('Hello')), paragraph(text('World')));
      const headings: string[] = [];
      visit(doc, {
        heading: (node) => {
          headings.push(extractText(node));
        },
      });
      expect(headings).toEqual(['Hello']);
    });
  });

  describe('cloneNode', () => {
    it('should create a deep copy', () => {
      const doc = makeDoc(paragraph(text('Hello')));
      const cloned = cloneNode(doc);
      expect(cloned).toEqual(doc);
      expect(cloned).not.toBe(doc);
      expect(cloned.children[0]).not.toBe(doc.children[0]);
    });
  });

  describe('transform', () => {
    it('should replace nodes', () => {
      const doc = makeDoc(heading(1, text('Old')));
      const result = transform(doc, (node) => {
        if (node.type === NodeType.Text && (node as TextNode).value === 'Old') {
          return text('New');
        }
        return node;
      });
      const resultText = extractText(result!);
      expect(resultText).toBe('New');
    });

    it('should remove nodes by returning null', () => {
      const doc = makeDoc(heading(1, text('Keep')), paragraph(text('Remove')));
      const result = transform(doc, (node) => {
        if (node.type === NodeType.Paragraph) return null;
        return node;
      }) as DocumentNode;
      expect(result.children).toHaveLength(1);
    });
  });

  describe('removeNodesByType', () => {
    it('should remove all nodes of a given type', () => {
      const doc = makeDoc(heading(1, text('H')), paragraph(text('P')));
      const result = removeNodesByType(doc, NodeType.Paragraph) as DocumentNode;
      expect(result.children).toHaveLength(1);
      expect(result.children[0].type).toBe(NodeType.Heading);
    });
  });

  describe('collectNodesByType', () => {
    it('should collect all nodes of a type', () => {
      const doc = makeDoc(
        heading(1, text('A')),
        heading(2, text('B')),
        paragraph(text('C'))
      );
      const headings = collectNodesByType<HeadingNode>(doc, NodeType.Heading);
      expect(headings).toHaveLength(2);
    });
  });

  describe('extractText', () => {
    it('should extract all text content', () => {
      const doc = makeDoc(
        heading(1, text('Hello ')),
        paragraph(text('World'))
      );
      expect(extractText(doc)).toBe('Hello World');
    });

    it('should include inline code text', () => {
      const doc = makeDoc(paragraph(
        text('Use '),
        { type: NodeType.InlineCode, value: 'npm' }
      ));
      expect(extractText(doc)).toBe('Use npm');
    });
  });

  describe('countNodes', () => {
    it('should count all nodes', () => {
      const doc = makeDoc(heading(1, text('H')), paragraph(text('P')));
      // doc(1) + heading(1) + text(1) + paragraph(1) + text(1) = 5
      expect(countNodes(doc)).toBe(5);
    });
  });

  describe('maxDepth', () => {
    it('should return max nesting depth', () => {
      const doc = makeDoc(paragraph(text('simple')));
      // doc -> paragraph -> text = depth 2
      expect(maxDepth(doc)).toBe(2);
    });
  });

  describe('getAstStats', () => {
    it('should return comprehensive stats', () => {
      const doc = makeDoc(
        heading(1, text('Title')),
        paragraph(text('Hello world foo bar')),
        paragraph({ type: NodeType.Link, url: 'http://x.com', title: null, children: [text('link')] })
      );
      const stats = getAstStats(doc);
      expect(stats.totalNodes).toBeGreaterThan(0);
      expect(stats.headingCount).toBe(1);
      expect(stats.linkCount).toBe(1);
      expect(stats.wordCount).toBeGreaterThan(0);
    });
  });
});
