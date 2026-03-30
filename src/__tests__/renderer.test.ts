import { renderToHtml } from '../renderer';
import { NodeType, DocumentNode, HeadingNode, ParagraphNode, CodeBlockNode, BlockquoteNode, ListNode, HorizontalRuleNode, TableNode } from '../types';

function makeDoc(...children: any[]): DocumentNode {
  return { type: NodeType.Document, children };
}

function text(value: string) {
  return { type: NodeType.Text, value };
}

describe('Renderer', () => {
  describe('Headings', () => {
    it('should render h1', () => {
      const doc = makeDoc({
        type: NodeType.Heading,
        level: 1,
        children: [text('Hello')],
      });
      expect(renderToHtml(doc)).toBe('<h1>Hello</h1>');
    });

    it('should render h3', () => {
      const doc = makeDoc({
        type: NodeType.Heading,
        level: 3,
        children: [text('Title')],
      });
      expect(renderToHtml(doc)).toBe('<h3>Title</h3>');
    });

    it('should render inline content in headings', () => {
      const doc = makeDoc({
        type: NodeType.Heading,
        level: 2,
        children: [
          text('Hello '),
          { type: NodeType.Strong, children: [text('World')] },
        ],
      });
      expect(renderToHtml(doc)).toBe('<h2>Hello <strong>World</strong></h2>');
    });
  });

  describe('Paragraphs', () => {
    it('should render paragraph', () => {
      const doc = makeDoc({
        type: NodeType.Paragraph,
        children: [text('Hello world')],
      });
      expect(renderToHtml(doc)).toBe('<p>Hello world</p>');
    });

    it('should escape HTML in text', () => {
      const doc = makeDoc({
        type: NodeType.Paragraph,
        children: [text('<script>alert("xss")</script>')],
      });
      expect(renderToHtml(doc)).toContain('&lt;script&gt;');
    });
  });

  describe('Code Blocks', () => {
    it('should render code block without language', () => {
      const doc = makeDoc({
        type: NodeType.CodeBlock,
        language: null,
        value: 'const x = 1;',
      });
      expect(renderToHtml(doc)).toBe('<pre><code>const x = 1;</code></pre>');
    });

    it('should render code block with language class', () => {
      const doc = makeDoc({
        type: NodeType.CodeBlock,
        language: 'javascript',
        value: 'console.log("hi");',
      });
      expect(renderToHtml(doc)).toContain('class="language-javascript"');
    });

    it('should escape HTML inside code blocks', () => {
      const doc = makeDoc({
        type: NodeType.CodeBlock,
        language: null,
        value: '<div>html</div>',
      });
      expect(renderToHtml(doc)).toContain('&lt;div&gt;');
    });
  });

  describe('Blockquotes', () => {
    it('should render blockquote', () => {
      const doc = makeDoc({
        type: NodeType.Blockquote,
        children: [{
          type: NodeType.Paragraph,
          children: [text('Quoted text')],
        }],
      });
      const html = renderToHtml(doc);
      expect(html).toContain('<blockquote>');
      expect(html).toContain('<p>Quoted text</p>');
    });
  });

  describe('Lists', () => {
    it('should render unordered list', () => {
      const doc = makeDoc({
        type: NodeType.List,
        ordered: false,
        start: 1,
        children: [
          { type: NodeType.ListItem, children: [text('Item 1')] },
          { type: NodeType.ListItem, children: [text('Item 2')] },
        ],
      });
      const html = renderToHtml(doc);
      expect(html).toContain('<ul>');
      expect(html).toContain('<li>Item 1</li>');
      expect(html).toContain('<li>Item 2</li>');
    });

    it('should render ordered list', () => {
      const doc = makeDoc({
        type: NodeType.List,
        ordered: true,
        start: 1,
        children: [
          { type: NodeType.ListItem, children: [text('First')] },
          { type: NodeType.ListItem, children: [text('Second')] },
        ],
      });
      const html = renderToHtml(doc);
      expect(html).toContain('<ol>');
    });

    it('should render ordered list with custom start', () => {
      const doc = makeDoc({
        type: NodeType.List,
        ordered: true,
        start: 5,
        children: [
          { type: NodeType.ListItem, children: [text('Fifth')] },
        ],
      });
      const html = renderToHtml(doc);
      expect(html).toContain('start="5"');
    });
  });

  describe('Horizontal Rules', () => {
    it('should render hr tag', () => {
      const doc = makeDoc({ type: NodeType.HorizontalRule });
      expect(renderToHtml(doc)).toBe('<hr>');
    });
  });

  describe('Inline Elements', () => {
    it('should render emphasis', () => {
      const doc = makeDoc({
        type: NodeType.Paragraph,
        children: [{ type: NodeType.Emphasis, children: [text('italic')] }],
      });
      expect(renderToHtml(doc)).toBe('<p><em>italic</em></p>');
    });

    it('should render strong', () => {
      const doc = makeDoc({
        type: NodeType.Paragraph,
        children: [{ type: NodeType.Strong, children: [text('bold')] }],
      });
      expect(renderToHtml(doc)).toBe('<p><strong>bold</strong></p>');
    });

    it('should render strikethrough', () => {
      const doc = makeDoc({
        type: NodeType.Paragraph,
        children: [{ type: NodeType.Strikethrough, children: [text('deleted')] }],
      });
      expect(renderToHtml(doc)).toBe('<p><del>deleted</del></p>');
    });

    it('should render inline code', () => {
      const doc = makeDoc({
        type: NodeType.Paragraph,
        children: [{ type: NodeType.InlineCode, value: 'code' }],
      });
      expect(renderToHtml(doc)).toBe('<p><code>code</code></p>');
    });

    it('should render link', () => {
      const doc = makeDoc({
        type: NodeType.Paragraph,
        children: [{
          type: NodeType.Link,
          url: 'https://example.com',
          title: null,
          children: [text('Example')],
        }],
      });
      expect(renderToHtml(doc)).toBe('<p><a href="https://example.com">Example</a></p>');
    });

    it('should render link with title', () => {
      const doc = makeDoc({
        type: NodeType.Paragraph,
        children: [{
          type: NodeType.Link,
          url: 'https://example.com',
          title: 'My Title',
          children: [text('Example')],
        }],
      });
      expect(renderToHtml(doc)).toContain('title="My Title"');
    });

    it('should render image', () => {
      const doc = makeDoc({
        type: NodeType.Paragraph,
        children: [{
          type: NodeType.Image,
          url: 'photo.jpg',
          alt: 'A photo',
          title: null,
        }],
      });
      expect(renderToHtml(doc)).toBe('<p><img src="photo.jpg" alt="A photo"></p>');
    });

    it('should render line break', () => {
      const doc = makeDoc({
        type: NodeType.Paragraph,
        children: [
          text('Line 1'),
          { type: NodeType.LineBreak },
          text('Line 2'),
        ],
      });
      expect(renderToHtml(doc)).toContain('<br>');
    });
  });

  describe('Tables', () => {
    it('should render a basic table', () => {
      const doc = makeDoc({
        type: NodeType.Table,
        alignments: ['none', 'none'],
        headers: [
          { type: NodeType.TableCell, alignment: 'none', children: [text('A')] },
          { type: NodeType.TableCell, alignment: 'none', children: [text('B')] },
        ],
        rows: [{
          type: NodeType.TableRow,
          children: [
            { type: NodeType.TableCell, alignment: 'none', children: [text('1')] },
            { type: NodeType.TableCell, alignment: 'none', children: [text('2')] },
          ],
        }],
      });
      const html = renderToHtml(doc);
      expect(html).toContain('<table>');
      expect(html).toContain('<th>A</th>');
      expect(html).toContain('<td>1</td>');
    });

    it('should render table alignment styles', () => {
      const doc = makeDoc({
        type: NodeType.Table,
        alignments: ['left', 'center', 'right'],
        headers: [
          { type: NodeType.TableCell, alignment: 'left', children: [text('L')] },
          { type: NodeType.TableCell, alignment: 'center', children: [text('C')] },
          { type: NodeType.TableCell, alignment: 'right', children: [text('R')] },
        ],
        rows: [],
      });
      const html = renderToHtml(doc);
      expect(html).toContain('style="text-align: left"');
      expect(html).toContain('style="text-align: center"');
      expect(html).toContain('style="text-align: right"');
    });
  });
});
