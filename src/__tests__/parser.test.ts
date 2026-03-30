import { parse } from '../parser';

describe('End-to-End: Markdown to HTML', () => {
  describe('Headings', () => {
    it('should convert # to h1', () => {
      expect(parse('# Hello')).toBe('<h1>Hello</h1>');
    });

    it('should convert ## to h2', () => {
      expect(parse('## Subtitle')).toBe('<h2>Subtitle</h2>');
    });

    it('should handle heading with inline formatting', () => {
      expect(parse('# Hello **World**')).toBe('<h1>Hello <strong>World</strong></h1>');
    });

    it('should strip trailing hashes from headings', () => {
      expect(parse('## Title ##')).toBe('<h2>Title</h2>');
    });
  });

  describe('Paragraphs', () => {
    it('should wrap text in p tags', () => {
      expect(parse('Hello world')).toBe('<p>Hello world</p>');
    });

    it('should create separate paragraphs from blank-line-separated text', () => {
      const result = parse('Paragraph 1\n\nParagraph 2');
      expect(result).toContain('<p>Paragraph 1</p>');
      expect(result).toContain('<p>Paragraph 2</p>');
    });
  });

  describe('Emphasis and Strong', () => {
    it('should render *italic* as em', () => {
      expect(parse('*italic*')).toBe('<p><em>italic</em></p>');
    });

    it('should render **bold** as strong', () => {
      expect(parse('**bold**')).toBe('<p><strong>bold</strong></p>');
    });

    it('should render ***bold italic***', () => {
      const result = parse('***both***');
      expect(result).toContain('<strong>');
      expect(result).toContain('<em>');
    });

    it('should handle emphasis within a paragraph', () => {
      const result = parse('This is *very* important');
      expect(result).toBe('<p>This is <em>very</em> important</p>');
    });
  });

  describe('Inline Code', () => {
    it('should render `code` in code tags', () => {
      expect(parse('Use `npm install`')).toBe('<p>Use <code>npm install</code></p>');
    });

    it('should escape HTML inside inline code', () => {
      const result = parse('Use `<div>` tag');
      expect(result).toContain('&lt;div&gt;');
    });
  });

  describe('Code Blocks', () => {
    it('should render fenced code blocks', () => {
      const input = '```\nconst x = 1;\n```';
      const result = parse(input);
      expect(result).toContain('<pre><code>');
      expect(result).toContain('const x = 1;');
    });

    it('should add language class to code blocks', () => {
      const input = '```typescript\nconst x: number = 1;\n```';
      const result = parse(input);
      expect(result).toContain('class="language-typescript"');
    });

    it('should escape HTML in code blocks', () => {
      const input = '```\n<script>alert("xss")</script>\n```';
      const result = parse(input);
      expect(result).toContain('&lt;script&gt;');
      expect(result).not.toContain('<script>');
    });
  });

  describe('Links', () => {
    it('should render markdown links', () => {
      const result = parse('[Example](https://example.com)');
      expect(result).toBe('<p><a href="https://example.com">Example</a></p>');
    });

    it('should render links with titles', () => {
      const result = parse('[Link](url "Title")');
      expect(result).toContain('title="Title"');
    });
  });

  describe('Images', () => {
    it('should render markdown images', () => {
      const result = parse('![Alt](image.png)');
      expect(result).toBe('<p><img src="image.png" alt="Alt"></p>');
    });
  });

  describe('Blockquotes', () => {
    it('should render blockquotes', () => {
      const result = parse('> Hello world');
      expect(result).toContain('<blockquote>');
      expect(result).toContain('Hello world');
    });

    it('should handle multi-line blockquotes', () => {
      const result = parse('> Line 1\n> Line 2');
      expect(result).toContain('<blockquote>');
    });
  });

  describe('Lists', () => {
    it('should render unordered lists', () => {
      const result = parse('- Item 1\n- Item 2\n- Item 3');
      expect(result).toContain('<ul>');
      expect(result).toContain('<li>');
    });

    it('should render ordered lists', () => {
      const result = parse('1. First\n2. Second\n3. Third');
      expect(result).toContain('<ol>');
      expect(result).toContain('<li>');
    });
  });

  describe('Horizontal Rules', () => {
    it('should render --- as hr', () => {
      expect(parse('---')).toBe('<hr>');
    });

    it('should render *** as hr', () => {
      expect(parse('***')).toBe('<hr>');
    });
  });

  describe('Strikethrough', () => {
    it('should render ~~text~~ as del', () => {
      const result = parse('~~deleted~~');
      expect(result).toBe('<p><del>deleted</del></p>');
    });
  });

  describe('Tables', () => {
    it('should render a basic table', () => {
      const input = '| Name | Age |\n| --- | --- |\n| Alice | 30 |';
      const result = parse(input);
      expect(result).toContain('<table>');
      expect(result).toContain('<th>Name</th>');
      expect(result).toContain('<td>Alice</td>');
    });

    it('should render table with alignment', () => {
      const input = '| Left | Center | Right |\n| :--- | :---: | ---: |\n| L | C | R |';
      const result = parse(input);
      expect(result).toContain('text-align: left');
      expect(result).toContain('text-align: center');
      expect(result).toContain('text-align: right');
    });
  });

  describe('Escape Sequences', () => {
    it('should escape asterisks', () => {
      const result = parse('\\*not italic\\*');
      expect(result).toBe('<p>*not italic*</p>');
      expect(result).not.toContain('<em>');
    });

    it('should escape brackets', () => {
      const result = parse('\\[not a link\\]');
      expect(result).not.toContain('<a');
    });
  });

  describe('Complex Documents', () => {
    it('should handle a multi-section document', () => {
      const input = [
        '# Title',
        '',
        'A paragraph with **bold** and *italic* text.',
        '',
        '## Code Example',
        '',
        '```javascript',
        'console.log("hello");',
        '```',
        '',
        '- Item one',
        '- Item two',
        '',
        '> A quote',
        '',
        '---',
      ].join('\n');

      const result = parse(input);
      expect(result).toContain('<h1>Title</h1>');
      expect(result).toContain('<strong>bold</strong>');
      expect(result).toContain('<em>italic</em>');
      expect(result).toContain('<h2>Code Example</h2>');
      expect(result).toContain('language-javascript');
      expect(result).toContain('<ul>');
      expect(result).toContain('<blockquote>');
      expect(result).toContain('<hr>');
    });

    it('should handle empty input', () => {
      expect(parse('')).toBe('');
    });

    it('should handle whitespace-only input', () => {
      expect(parse('   \n\n   ')).toBe('');
    });
  });
});
