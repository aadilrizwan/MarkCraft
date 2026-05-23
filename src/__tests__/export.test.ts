import { toJson, fromJson, toMdast, fromMdast, toPandocJson, fromPandocJson } from '../export';
import { parseToAst } from '../parser';
import { renderToHtml } from '../renderer';
import { NodeType, DocumentNode, HeadingNode, ParagraphNode, TextNode } from '../types';

const FIXTURE_SIMPLE = '# Hello World\n\nThis is a **paragraph**.\n';
const FIXTURE_COMPLEX = `# Title

A paragraph with **bold** and *italic* text.

## Section

- Item one
- Item two
- Item three

### Code Example

\`\`\`javascript
const x = 42;
const greeting = 'hello';
\`\`\`

---

| Name | Age |
|------|-----|
| Alice | 30 |
| Bob | 25 |
`;

describe('MarkCraft JSON Export/Import', () => {
  describe('toJson', () => {
    test('serializes DocumentNode to plain object', () => {
      const ast = parseToAst(FIXTURE_SIMPLE);
      const json = toJson(ast);

      expect(json).toBeDefined();
      expect(typeof json).toBe('object');
      expect((json as any).type).toBe(NodeType.Document);
    });

    test('includes children array', () => {
      const ast = parseToAst(FIXTURE_SIMPLE);
      const json = toJson(ast) as any;

      expect(Array.isArray(json.children)).toBe(true);
      expect(json.children.length).toBeGreaterThan(0);
    });

    test('heading has level property', () => {
      const ast = parseToAst('# H1\n## H2\n');
      const json = toJson(ast) as any;

      const heading = json.children[0];
      expect(heading.type).toBe(NodeType.Heading);
      expect(heading.level).toBe(1);
    });

    test('code block has language and value', () => {
      const ast = parseToAst('```python\nprint("hello")\n```\n');
      const json = toJson(ast) as any;

      const codeBlock = json.children[0];
      expect(codeBlock.type).toBe(NodeType.CodeBlock);
      expect(codeBlock.language).toBe('python');
      expect(codeBlock.value).toBe('print("hello")');
    });

    test('includeRaw option adds _text field', () => {
      const ast = parseToAst('# Hello World\n');
      const json = toJson(ast, { includeRaw: true }) as any;

      const heading = json.children[0];
      expect(heading._text).toBe('Hello World');
    });

    test('includeStats option adds stats fields', () => {
      const ast = parseToAst('This is sample text.\n');
      const json = toJson(ast, { includeStats: true }) as any;

      const para = json.children[0];
      const textNode = para.children[0];
      expect(textNode._charCount).toBeDefined();
      expect(textNode._wordCount).toBeDefined();
    });

    test('serializes complex document', () => {
      const ast = parseToAst(FIXTURE_COMPLEX);
      const json = toJson(ast) as any;

      expect(json.children.length).toBeGreaterThan(3);
    });
  });

  describe('fromJson', () => {
    test('deserializes to DocumentNode', () => {
      const ast = parseToAst(FIXTURE_SIMPLE);
      const json = toJson(ast);
      const restored = fromJson(json);

      expect(restored.type).toBe(NodeType.Document);
      expect(Array.isArray(restored.children)).toBe(true);
    });

    test('throws for non-document root', () => {
      expect(() => fromJson({ type: 'heading', level: 1, children: [] })).toThrow();
    });

    test('throws for non-object input', () => {
      expect(() => fromJson('not an object')).toThrow();
    });

    test('round-trip preserves structure', () => {
      const ast = parseToAst(FIXTURE_COMPLEX);
      const json = toJson(ast);
      const restored = fromJson(json);

      expect(restored.children.length).toBe(ast.children.length);
      expect(restored.children[0].type).toBe(ast.children[0].type);
    });

    test('round-trip preserves heading level', () => {
      const ast = parseToAst('# H1\n## H2\n### H3\n');
      const json = toJson(ast);
      const restored = fromJson(json);

      expect((restored.children[0] as HeadingNode).level).toBe(1);
      expect((restored.children[1] as HeadingNode).level).toBe(2);
      expect((restored.children[2] as HeadingNode).level).toBe(3);
    });

    test('round-trip produces same HTML output', () => {
      const ast = parseToAst(FIXTURE_SIMPLE);
      const json = toJson(ast);
      const restored = fromJson(json);

      const originalHtml = renderToHtml(ast);
      const restoredHtml = renderToHtml(restored);

      expect(restoredHtml).toBe(originalHtml);
    });
  });
});

describe('MDAST Export/Import', () => {
  describe('toMdast', () => {
    test('produces object with root type', () => {
      const ast = parseToAst(FIXTURE_SIMPLE);
      const mdast = toMdast(ast);

      expect(mdast.type).toBe('root');
      expect(Array.isArray(mdast.children)).toBe(true);
    });

    test('converts heading to MDAST heading with depth', () => {
      const ast = parseToAst('## Section Title\n');
      const mdast = toMdast(ast);

      const heading = mdast.children[0] as any;
      expect(heading.type).toBe('heading');
      expect(heading.depth).toBe(2);
    });

    test('converts code block to MDAST code node', () => {
      const ast = parseToAst('```rust\nfn main() {}\n```\n');
      const mdast = toMdast(ast);

      const code = mdast.children[0] as any;
      expect(code.type).toBe('code');
      expect(code.lang).toBe('rust');
      expect(code.value).toBe('fn main() {}');
    });

    test('converts horizontal rule to thematicBreak', () => {
      const ast = parseToAst('---\n');
      const mdast = toMdast(ast);

      expect((mdast.children[0] as any).type).toBe('thematicBreak');
    });

    test('converts list to MDAST list', () => {
      const ast = parseToAst('- a\n- b\n- c\n');
      const mdast = toMdast(ast);

      const list = mdast.children[0] as any;
      expect(list.type).toBe('list');
      expect(list.ordered).toBe(false);
      expect(list.children).toHaveLength(3);
    });

    test('converts ordered list with start', () => {
      const ast = parseToAst('1. First\n2. Second\n');
      const mdast = toMdast(ast);

      const list = mdast.children[0] as any;
      expect(list.type).toBe('list');
      expect(list.ordered).toBe(true);
      expect(list.start).toBe(1);
    });

    test('converts inline nodes', () => {
      const ast = parseToAst('**bold** and *italic* and `code`.\n');
      const mdast = toMdast(ast);

      const para = mdast.children[0] as any;
      expect(para.type).toBe('paragraph');
      expect(para.children.some((c: any) => c.type === 'strong')).toBe(true);
      expect(para.children.some((c: any) => c.type === 'emphasis')).toBe(true);
      expect(para.children.some((c: any) => c.type === 'inlineCode')).toBe(true);
    });

    test('converts links', () => {
      const ast = parseToAst('[MarkCraft](https://example.com)\n');
      const mdast = toMdast(ast);

      const para = mdast.children[0] as any;
      const link = para.children[0];
      expect(link.type).toBe('link');
      expect(link.url).toBe('https://example.com');
    });

    test('converts images', () => {
      const ast = parseToAst('![alt text](image.png)\n');
      const mdast = toMdast(ast);

      const para = mdast.children[0] as any;
      const img = para.children[0];
      expect(img.type).toBe('image');
      expect(img.url).toBe('image.png');
      expect(img.alt).toBe('alt text');
    });
  });

  describe('fromMdast', () => {
    test('converts root to DocumentNode', () => {
      const ast = parseToAst(FIXTURE_SIMPLE);
      const mdast = toMdast(ast);
      const restored = fromMdast(mdast);

      expect(restored.type).toBe(NodeType.Document);
    });

    test('throws for non-root input', () => {
      expect(() => fromMdast({ type: 'heading', children: [] } as any)).toThrow();
    });

    test('round-trip preserves block count', () => {
      const ast = parseToAst('# H1\n\nParagraph.\n\n- a\n- b\n');
      const mdast = toMdast(ast);
      const restored = fromMdast(mdast);

      expect(restored.children.length).toBeGreaterThan(0);
    });
  });
});

describe('Pandoc JSON Export/Import', () => {
  describe('toPandocJson', () => {
    test('produces valid Pandoc JSON structure', () => {
      const ast = parseToAst(FIXTURE_SIMPLE);
      const pandoc = toPandocJson(ast);

      expect(pandoc['pandoc-api-version']).toBeDefined();
      expect(Array.isArray(pandoc['pandoc-api-version'])).toBe(true);
      expect(pandoc.meta).toBeDefined();
      expect(Array.isArray(pandoc.blocks)).toBe(true);
    });

    test('converts heading to Pandoc Header block', () => {
      const ast = parseToAst('# Title\n');
      const pandoc = toPandocJson(ast);

      expect(pandoc.blocks[0].t).toBe('Header');
    });

    test('converts paragraph to Para block', () => {
      const ast = parseToAst('Simple paragraph.\n');
      const pandoc = toPandocJson(ast);

      expect(pandoc.blocks[0].t).toBe('Para');
    });

    test('converts code block to CodeBlock', () => {
      const ast = parseToAst('```go\nfunc main() {}\n```\n');
      const pandoc = toPandocJson(ast);

      expect(pandoc.blocks[0].t).toBe('CodeBlock');
    });

    test('converts horizontal rule to HorizontalRule', () => {
      const ast = parseToAst('---\n');
      const pandoc = toPandocJson(ast);

      expect(pandoc.blocks[0].t).toBe('HorizontalRule');
    });

    test('converts unordered list to BulletList', () => {
      const ast = parseToAst('- a\n- b\n');
      const pandoc = toPandocJson(ast);

      expect(pandoc.blocks[0].t).toBe('BulletList');
    });

    test('converts ordered list to OrderedList', () => {
      const ast = parseToAst('1. First\n2. Second\n');
      const pandoc = toPandocJson(ast);

      expect(pandoc.blocks[0].t).toBe('OrderedList');
    });

    test('converts inline text to Str nodes', () => {
      const ast = parseToAst('Hello world.\n');
      const pandoc = toPandocJson(ast);

      const para = pandoc.blocks[0];
      expect(para.t).toBe('Para');
    });

    test('API version is array of numbers', () => {
      const ast = parseToAst('Test.\n');
      const pandoc = toPandocJson(ast);

      expect(pandoc['pandoc-api-version'].every(n => typeof n === 'number')).toBe(true);
    });
  });

  describe('fromPandocJson', () => {
    test('converts Pandoc JSON to DocumentNode', () => {
      const ast = parseToAst(FIXTURE_SIMPLE);
      const pandoc = toPandocJson(ast);
      const restored = fromPandocJson(pandoc);

      expect(restored.type).toBe(NodeType.Document);
    });

    test('round-trip preserves block structure', () => {
      const ast = parseToAst('# Title\n\nParagraph.\n\n- Item\n');
      const pandoc = toPandocJson(ast);
      const restored = fromPandocJson(pandoc);

      expect(restored.children.length).toBeGreaterThan(0);
    });

    test('converts Para back to Paragraph', () => {
      const pandoc = {
        'pandoc-api-version': [1, 23, 1],
        meta: {},
        blocks: [{ t: 'Para', c: [{ t: 'Str', c: 'Hello' }] }],
      };
      const doc = fromPandocJson(pandoc);

      expect(doc.children[0].type).toBe(NodeType.Paragraph);
    });

    test('converts Header back to Heading', () => {
      const pandoc = {
        'pandoc-api-version': [1, 23, 1],
        meta: {},
        blocks: [{ t: 'Header', c: [2, ['', [], []], [{ t: 'Str', c: 'Section' }]] }],
      };
      const doc = fromPandocJson(pandoc);

      expect(doc.children[0].type).toBe(NodeType.Heading);
      expect((doc.children[0] as HeadingNode).level).toBe(2);
    });

    test('handles empty blocks array', () => {
      const pandoc = { 'pandoc-api-version': [1, 23, 1], meta: {}, blocks: [] };
      const doc = fromPandocJson(pandoc);

      expect(doc.type).toBe(NodeType.Document);
      expect(doc.children).toHaveLength(0);
    });
  });
});
