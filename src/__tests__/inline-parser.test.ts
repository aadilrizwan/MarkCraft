import { parseInline } from '../inline-parser';
import { NodeType } from '../types';

describe('Inline Parser', () => {
  describe('Plain Text', () => {
    it('should parse plain text as a single Text node', () => {
      const nodes = parseInline('Hello world');
      expect(nodes).toHaveLength(1);
      expect(nodes[0].type).toBe(NodeType.Text);
      expect((nodes[0] as any).value).toBe('Hello world');
    });

    it('should handle empty string', () => {
      const nodes = parseInline('');
      expect(nodes).toHaveLength(0);
    });
  });

  describe('Emphasis', () => {
    it('should parse *italic* text', () => {
      const nodes = parseInline('This is *italic* text');
      expect(nodes).toHaveLength(3);
      expect(nodes[0].type).toBe(NodeType.Text);
      expect(nodes[1].type).toBe(NodeType.Emphasis);
      expect(nodes[2].type).toBe(NodeType.Text);
    });

    it('should parse _italic_ text with underscores', () => {
      const nodes = parseInline('This is _italic_ text');
      expect(nodes[1].type).toBe(NodeType.Emphasis);
    });

    it('should parse **bold** text', () => {
      const nodes = parseInline('This is **bold** text');
      expect(nodes[1].type).toBe(NodeType.Strong);
    });

    it('should parse __bold__ text with underscores', () => {
      const nodes = parseInline('This is __bold__ text');
      expect(nodes[1].type).toBe(NodeType.Strong);
    });

    it('should parse ***bold italic*** text', () => {
      const nodes = parseInline('***bold italic***');
      expect(nodes).toHaveLength(1);
      expect(nodes[0].type).toBe(NodeType.Strong);
      const strong = nodes[0] as any;
      expect(strong.children[0].type).toBe(NodeType.Emphasis);
    });

    it('should not parse unclosed emphasis markers', () => {
      const nodes = parseInline('*no closing delimiter');
      // Unclosed emphasis should remain as plain text
      expect(nodes.some(n => n.type === NodeType.Emphasis)).toBe(false);
    });
  });

  describe('Inline Code', () => {
    it('should parse `inline code`', () => {
      const nodes = parseInline('Use `npm install` here');
      expect(nodes).toHaveLength(3);
      expect(nodes[1].type).toBe(NodeType.InlineCode);
      expect((nodes[1] as any).value).toBe('npm install');
    });

    it('should handle double backtick code spans', () => {
      const nodes = parseInline('Use ``code with ` backtick`` here');
      expect(nodes[1].type).toBe(NodeType.InlineCode);
      expect((nodes[1] as any).value).toBe('code with ` backtick');
    });

    it('should strip one leading and trailing space in code spans', () => {
      const nodes = parseInline('`` code ``');
      expect((nodes[0] as any).value).toBe('code');
    });
  });

  describe('Links', () => {
    it('should parse [text](url) links', () => {
      const nodes = parseInline('Click [here](https://example.com) now');
      expect(nodes).toHaveLength(3);
      expect(nodes[1].type).toBe(NodeType.Link);
      expect((nodes[1] as any).url).toBe('https://example.com');
    });

    it('should parse links with titles', () => {
      const nodes = parseInline('[link](url "Title Text")');
      expect((nodes[0] as any).title).toBe('Title Text');
    });

    it('should parse inline content within link text', () => {
      const nodes = parseInline('[**bold link**](url)');
      const link = nodes[0] as any;
      expect(link.children[0].type).toBe(NodeType.Strong);
    });

    it('should handle links with parentheses in URL', () => {
      const nodes = parseInline('[wiki](https://en.wikipedia.org/wiki/Foo_(bar))');
      expect(nodes[0].type).toBe(NodeType.Link);
      expect((nodes[0] as any).url).toBe('https://en.wikipedia.org/wiki/Foo_(bar)');
    });
  });

  describe('Images', () => {
    it('should parse ![alt](url) images', () => {
      const nodes = parseInline('![Alt text](image.png)');
      expect(nodes).toHaveLength(1);
      expect(nodes[0].type).toBe(NodeType.Image);
      expect((nodes[0] as any).alt).toBe('Alt text');
      expect((nodes[0] as any).url).toBe('image.png');
    });

    it('should parse images with titles', () => {
      const nodes = parseInline('![Alt](img.png "Title")');
      expect((nodes[0] as any).title).toBe('Title');
    });
  });

  describe('Strikethrough', () => {
    it('should parse ~~strikethrough~~ text', () => {
      const nodes = parseInline('This is ~~deleted~~ text');
      expect(nodes).toHaveLength(3);
      expect(nodes[1].type).toBe(NodeType.Strikethrough);
    });

    it('should not parse single tildes as strikethrough', () => {
      const nodes = parseInline('~not strikethrough~');
      expect(nodes.some(n => n.type === NodeType.Strikethrough)).toBe(false);
    });
  });

  describe('Escape Sequences', () => {
    it('should handle escaped asterisks', () => {
      const nodes = parseInline('\\*not italic\\*');
      expect(nodes).toHaveLength(1);
      expect(nodes[0].type).toBe(NodeType.Text);
      expect((nodes[0] as any).value).toBe('*not italic*');
    });

    it('should handle escaped brackets', () => {
      const nodes = parseInline('\\[not a link\\]');
      expect(nodes[0].type).toBe(NodeType.Text);
      expect((nodes[0] as any).value).toBe('[not a link]');
    });

    it('should handle escaped backslashes', () => {
      const nodes = parseInline('\\\\backslash');
      expect((nodes[0] as any).value).toBe('\\backslash');
    });
  });

  describe('Line Breaks', () => {
    it('should parse two trailing spaces as hard line break', () => {
      const nodes = parseInline('Line one  \nLine two');
      expect(nodes.some(n => n.type === NodeType.LineBreak)).toBe(true);
    });

    it('should treat single newline as soft break (space)', () => {
      const nodes = parseInline('Line one\nLine two');
      const text = nodes.map(n => (n as any).value || '').join('');
      expect(text).toContain(' ');
    });
  });

  describe('Mixed Inline Content', () => {
    it('should handle bold inside italic', () => {
      const nodes = parseInline('*italic and **bold** text*');
      expect(nodes[0].type).toBe(NodeType.Emphasis);
    });

    it('should handle code inside a link', () => {
      const nodes = parseInline('[`code`](url)');
      const link = nodes[0] as any;
      expect(link.type).toBe(NodeType.Link);
      expect(link.children[0].type).toBe(NodeType.InlineCode);
    });

    it('should not process emphasis inside inline code', () => {
      const nodes = parseInline('`**not bold**`');
      expect(nodes[0].type).toBe(NodeType.InlineCode);
      expect((nodes[0] as any).value).toBe('**not bold**');
    });
  });
});
