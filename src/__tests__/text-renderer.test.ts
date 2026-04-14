import { renderToText, TextRenderOptions } from '../text-renderer';
import { NodeType, DocumentNode } from '../types';

function makeDoc(...children: any[]): DocumentNode {
  return { type: NodeType.Document, children };
}

function text(value: string) {
  return { type: NodeType.Text, value };
}

describe('Text Renderer', () => {
  describe('Headings', () => {
    it('should render h1 with underline', () => {
      const doc = makeDoc({ type: NodeType.Heading, level: 1, children: [text('Title')] });
      const result = renderToText(doc);
      expect(result).toContain('Title');
      expect(result).toContain('=====');
    });

    it('should render h2 with dash underline', () => {
      const doc = makeDoc({ type: NodeType.Heading, level: 2, children: [text('Section')] });
      const result = renderToText(doc);
      expect(result).toContain('Section');
      expect(result).toContain('-------');
    });

    it('should uppercase headings when option enabled', () => {
      const doc = makeDoc({ type: NodeType.Heading, level: 1, children: [text('Title')] });
      const result = renderToText(doc, { uppercaseHeadings: true });
      expect(result).toContain('TITLE');
    });
  });

  describe('Paragraphs', () => {
    it('should render paragraph text', () => {
      const doc = makeDoc({ type: NodeType.Paragraph, children: [text('Hello world')] });
      expect(renderToText(doc)).toBe('Hello world');
    });
  });

  describe('Code Blocks', () => {
    it('should render code block with borders', () => {
      const doc = makeDoc({ type: NodeType.CodeBlock, language: 'js', value: 'const x = 1;' });
      const result = renderToText(doc);
      expect(result).toContain('const x = 1;');
      expect(result).toContain('[js]');
      expect(result).toContain('┌');
      expect(result).toContain('└');
    });

    it('should render code block without language', () => {
      const doc = makeDoc({ type: NodeType.CodeBlock, language: null, value: 'code' });
      const result = renderToText(doc);
      expect(result).toContain('code');
      expect(result).not.toContain('[');
    });
  });

  describe('Lists', () => {
    it('should render unordered list with bullets', () => {
      const doc = makeDoc({
        type: NodeType.List,
        ordered: false,
        start: 1,
        children: [
          { type: NodeType.ListItem, children: [text('Item 1')] },
          { type: NodeType.ListItem, children: [text('Item 2')] },
        ],
      });
      const result = renderToText(doc);
      expect(result).toContain('• Item 1');
      expect(result).toContain('• Item 2');
    });

    it('should render ordered list with numbers', () => {
      const doc = makeDoc({
        type: NodeType.List,
        ordered: true,
        start: 1,
        children: [
          { type: NodeType.ListItem, children: [text('First')] },
          { type: NodeType.ListItem, children: [text('Second')] },
        ],
      });
      const result = renderToText(doc);
      expect(result).toContain('1. First');
      expect(result).toContain('2. Second');
    });
  });

  describe('Links', () => {
    it('should show URL inline when enabled', () => {
      const doc = makeDoc({
        type: NodeType.Paragraph,
        children: [{
          type: NodeType.Link,
          url: 'https://example.com',
          title: null,
          children: [text('Example')],
        }],
      });
      const result = renderToText(doc, { showUrls: true });
      expect(result).toContain('Example (https://example.com)');
    });

    it('should hide URLs when disabled', () => {
      const doc = makeDoc({
        type: NodeType.Paragraph,
        children: [{
          type: NodeType.Link,
          url: 'https://example.com',
          title: null,
          children: [text('Example')],
        }],
      });
      const result = renderToText(doc, { showUrls: false });
      expect(result).not.toContain('https://');
    });
  });

  describe('Images', () => {
    it('should show image alt text', () => {
      const doc = makeDoc({
        type: NodeType.Paragraph,
        children: [{ type: NodeType.Image, url: 'photo.jpg', alt: 'A sunset', title: null }],
      });
      const result = renderToText(doc, { showImageAlt: true });
      expect(result).toContain('[Image: A sunset]');
    });
  });

  describe('Blockquotes', () => {
    it('should render with pipe prefix', () => {
      const doc = makeDoc({
        type: NodeType.Blockquote,
        children: [{ type: NodeType.Paragraph, children: [text('Quoted text')] }],
      });
      const result = renderToText(doc);
      expect(result).toContain('│ Quoted text');
    });
  });

  describe('Horizontal Rules', () => {
    it('should render as line of characters', () => {
      const doc = makeDoc({ type: NodeType.HorizontalRule });
      const result = renderToText(doc);
      expect(result).toContain('─'.repeat(40));
    });

    it('should respect custom width', () => {
      const doc = makeDoc({ type: NodeType.HorizontalRule });
      const result = renderToText(doc, { hrWidth: 20, hrChar: '-' });
      expect(result).toContain('-'.repeat(20));
    });
  });

  describe('Tables', () => {
    it('should render table with box drawing', () => {
      const doc = makeDoc({
        type: NodeType.Table,
        alignments: ['none', 'none'],
        headers: [
          { type: NodeType.TableCell, alignment: 'none', children: [text('Name')] },
          { type: NodeType.TableCell, alignment: 'none', children: [text('Age')] },
        ],
        rows: [{
          type: NodeType.TableRow,
          children: [
            { type: NodeType.TableCell, alignment: 'none', children: [text('Alice')] },
            { type: NodeType.TableCell, alignment: 'none', children: [text('30')] },
          ],
        }],
      });
      const result = renderToText(doc);
      expect(result).toContain('Name');
      expect(result).toContain('Alice');
      expect(result).toContain('┌');
      expect(result).toContain('├');
      expect(result).toContain('└');
    });
  });

  describe('Inline Formatting', () => {
    it('should strip emphasis markers', () => {
      const doc = makeDoc({
        type: NodeType.Paragraph,
        children: [
          text('Hello '),
          { type: NodeType.Strong, children: [text('bold')] },
          text(' world'),
        ],
      });
      const result = renderToText(doc);
      expect(result).toBe('Hello bold world');
    });

    it('should strip strikethrough markers', () => {
      const doc = makeDoc({
        type: NodeType.Paragraph,
        children: [{ type: NodeType.Strikethrough, children: [text('deleted')] }],
      });
      expect(renderToText(doc)).toBe('deleted');
    });
  });
});
