import { formatMarkdown, FormatterOptions } from '../formatter';
import { NodeType, DocumentNode } from '../types';

function makeDoc(...children: any[]): DocumentNode {
  return { type: NodeType.Document, children };
}

function text(value: string) {
  return { type: NodeType.Text, value };
}

describe('Markdown Formatter', () => {
  describe('Headings', () => {
    it('should format ATX headings', () => {
      const doc = makeDoc({ type: NodeType.Heading, level: 1, children: [text('Title')] });
      const result = formatMarkdown(doc);
      expect(result.trim()).toBe('# Title');
    });

    it('should format different heading levels', () => {
      const doc = makeDoc(
        { type: NodeType.Heading, level: 1, children: [text('H1')] },
        { type: NodeType.Heading, level: 3, children: [text('H3')] }
      );
      const result = formatMarkdown(doc);
      expect(result).toContain('# H1');
      expect(result).toContain('### H3');
    });

    it('should format setext headings when configured', () => {
      const doc = makeDoc({ type: NodeType.Heading, level: 1, children: [text('Title')] });
      const result = formatMarkdown(doc, { headingStyle: 'setext' });
      expect(result).toContain('Title');
      expect(result).toContain('=====');
    });

    it('should add trailing hashes when configured', () => {
      const doc = makeDoc({ type: NodeType.Heading, level: 2, children: [text('Title')] });
      const result = formatMarkdown(doc, { headingTrailingHash: true });
      expect(result.trim()).toBe('## Title ##');
    });
  });

  describe('Paragraphs', () => {
    it('should format paragraph text', () => {
      const doc = makeDoc({ type: NodeType.Paragraph, children: [text('Hello world')] });
      expect(formatMarkdown(doc).trim()).toBe('Hello world');
    });
  });

  describe('Code Blocks', () => {
    it('should format with backtick fences', () => {
      const doc = makeDoc({ type: NodeType.CodeBlock, language: 'js', value: 'const x = 1;' });
      const result = formatMarkdown(doc);
      expect(result).toContain('```js');
      expect(result).toContain('const x = 1;');
      expect(result).toContain('```');
    });

    it('should format with tilde fences when configured', () => {
      const doc = makeDoc({ type: NodeType.CodeBlock, language: null, value: 'code' });
      const result = formatMarkdown(doc, { fenceChar: '~' });
      expect(result).toContain('~~~');
    });
  });

  describe('Lists', () => {
    it('should format unordered lists with configured bullet', () => {
      const doc = makeDoc({
        type: NodeType.List,
        ordered: false,
        start: 1,
        children: [
          { type: NodeType.ListItem, children: [text('Item 1')] },
          { type: NodeType.ListItem, children: [text('Item 2')] },
        ],
      });
      const result = formatMarkdown(doc, { bulletChar: '*' });
      expect(result).toContain('* Item 1');
      expect(result).toContain('* Item 2');
    });

    it('should format ordered lists with numbers', () => {
      const doc = makeDoc({
        type: NodeType.List,
        ordered: true,
        start: 1,
        children: [
          { type: NodeType.ListItem, children: [text('First')] },
          { type: NodeType.ListItem, children: [text('Second')] },
        ],
      });
      const result = formatMarkdown(doc);
      expect(result).toContain('1. First');
      expect(result).toContain('2. Second');
    });
  });

  describe('Blockquotes', () => {
    it('should format with > prefix', () => {
      const doc = makeDoc({
        type: NodeType.Blockquote,
        children: [{ type: NodeType.Paragraph, children: [text('Quote')] }],
      });
      const result = formatMarkdown(doc);
      expect(result).toContain('> Quote');
    });
  });

  describe('Horizontal Rules', () => {
    it('should use configured HR style', () => {
      const doc = makeDoc({ type: NodeType.HorizontalRule });
      expect(formatMarkdown(doc, { hrStyle: '---' }).trim()).toBe('---');
      expect(formatMarkdown(doc, { hrStyle: '***' }).trim()).toBe('***');
      expect(formatMarkdown(doc, { hrStyle: '___' }).trim()).toBe('___');
    });
  });

  describe('Inline Elements', () => {
    it('should format emphasis with configured character', () => {
      const doc = makeDoc({
        type: NodeType.Paragraph,
        children: [{ type: NodeType.Emphasis, children: [text('italic')] }],
      });
      expect(formatMarkdown(doc, { emphasisChar: '*' }).trim()).toBe('*italic*');
      expect(formatMarkdown(doc, { emphasisChar: '_' }).trim()).toBe('_italic_');
    });

    it('should format strong with doubled emphasis character', () => {
      const doc = makeDoc({
        type: NodeType.Paragraph,
        children: [{ type: NodeType.Strong, children: [text('bold')] }],
      });
      expect(formatMarkdown(doc).trim()).toBe('**bold**');
    });

    it('should format strikethrough', () => {
      const doc = makeDoc({
        type: NodeType.Paragraph,
        children: [{ type: NodeType.Strikethrough, children: [text('deleted')] }],
      });
      expect(formatMarkdown(doc).trim()).toBe('~~deleted~~');
    });

    it('should format inline code', () => {
      const doc = makeDoc({
        type: NodeType.Paragraph,
        children: [{ type: NodeType.InlineCode, value: 'code' }],
      });
      expect(formatMarkdown(doc).trim()).toBe('`code`');
    });

    it('should format links', () => {
      const doc = makeDoc({
        type: NodeType.Paragraph,
        children: [{
          type: NodeType.Link,
          url: 'https://example.com',
          title: null,
          children: [text('Example')],
        }],
      });
      expect(formatMarkdown(doc).trim()).toBe('[Example](https://example.com)');
    });

    it('should format links with titles', () => {
      const doc = makeDoc({
        type: NodeType.Paragraph,
        children: [{
          type: NodeType.Link,
          url: 'url',
          title: 'My Title',
          children: [text('Link')],
        }],
      });
      expect(formatMarkdown(doc).trim()).toBe('[Link](url "My Title")');
    });

    it('should format images', () => {
      const doc = makeDoc({
        type: NodeType.Paragraph,
        children: [{ type: NodeType.Image, url: 'photo.jpg', alt: 'Alt', title: null }],
      });
      expect(formatMarkdown(doc).trim()).toBe('![Alt](photo.jpg)');
    });
  });

  describe('Tables', () => {
    it('should format table with alignment', () => {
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
      const result = formatMarkdown(doc);
      expect(result).toContain('| L');
      expect(result).toContain(':--');
      expect(result).toContain(':-:');
      expect(result).toContain('--:');
    });
  });
});
