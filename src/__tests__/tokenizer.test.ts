import { tokenize } from '../tokenizer';
import { TokenType } from '../types';

describe('Tokenizer', () => {
  describe('Headings', () => {
    it('should tokenize ATX headings level 1-6', () => {
      const tokens = tokenize('# Heading 1\n## Heading 2\n### Heading 3');
      expect(tokens).toHaveLength(3);
      expect(tokens[0].type).toBe(TokenType.Heading);
      expect((tokens[0] as any).level).toBe(1);
      expect((tokens[0] as any).content).toBe('Heading 1');
      expect((tokens[1] as any).level).toBe(2);
      expect((tokens[2] as any).level).toBe(3);
    });

    it('should strip trailing hash marks from headings', () => {
      const tokens = tokenize('# Heading 1 ##');
      expect((tokens[0] as any).content).toBe('Heading 1');
    });

    it('should not tokenize headings without space after #', () => {
      const tokens = tokenize('#NotAHeading');
      expect(tokens[0].type).toBe(TokenType.Paragraph);
    });

    it('should not tokenize more than 6 hashes as heading', () => {
      const tokens = tokenize('####### Not a heading');
      expect(tokens[0].type).toBe(TokenType.Paragraph);
    });
  });

  describe('Paragraphs', () => {
    it('should tokenize plain text as paragraph', () => {
      const tokens = tokenize('Hello world');
      expect(tokens).toHaveLength(1);
      expect(tokens[0].type).toBe(TokenType.Paragraph);
      expect((tokens[0] as any).content).toBe('Hello world');
    });

    it('should merge consecutive non-blank lines into one paragraph', () => {
      const tokens = tokenize('Line one\nLine two');
      expect(tokens).toHaveLength(1);
      expect((tokens[0] as any).content).toBe('Line one\nLine two');
    });

    it('should split paragraphs on blank lines', () => {
      const tokens = tokenize('Paragraph one\n\nParagraph two');
      expect(tokens).toHaveLength(2);
      expect(tokens[0].type).toBe(TokenType.Paragraph);
      expect(tokens[1].type).toBe(TokenType.Paragraph);
    });
  });

  describe('Horizontal Rules', () => {
    it('should tokenize --- as horizontal rule', () => {
      const tokens = tokenize('---');
      expect(tokens).toHaveLength(1);
      expect(tokens[0].type).toBe(TokenType.HorizontalRule);
    });

    it('should tokenize *** as horizontal rule', () => {
      const tokens = tokenize('***');
      expect(tokens[0].type).toBe(TokenType.HorizontalRule);
    });

    it('should tokenize ___ as horizontal rule', () => {
      const tokens = tokenize('___');
      expect(tokens[0].type).toBe(TokenType.HorizontalRule);
    });
  });

  describe('Fenced Code Blocks', () => {
    it('should tokenize fenced code blocks with backticks', () => {
      const input = '```\ncode here\n```';
      const tokens = tokenize(input);
      expect(tokens).toHaveLength(1);
      expect(tokens[0].type).toBe(TokenType.CodeBlock);
      expect((tokens[0] as any).content).toBe('code here');
    });

    it('should capture language identifier', () => {
      const input = '```javascript\nconsole.log("hi");\n```';
      const tokens = tokenize(input);
      expect((tokens[0] as any).language).toBe('javascript');
    });

    it('should handle code blocks with no language', () => {
      const input = '```\nplain code\n```';
      const tokens = tokenize(input);
      expect((tokens[0] as any).language).toBeNull();
    });

    it('should preserve content inside code blocks', () => {
      const input = '```\n# Not a heading\n- Not a list\n```';
      const tokens = tokenize(input);
      expect(tokens).toHaveLength(1);
      expect((tokens[0] as any).content).toBe('# Not a heading\n- Not a list');
    });
  });

  describe('Blockquotes', () => {
    it('should tokenize single-line blockquote', () => {
      const tokens = tokenize('> Hello');
      expect(tokens).toHaveLength(1);
      expect(tokens[0].type).toBe(TokenType.Blockquote);
      expect((tokens[0] as any).content).toBe('Hello');
    });

    it('should tokenize multi-line blockquote', () => {
      const tokens = tokenize('> Line 1\n> Line 2');
      expect(tokens).toHaveLength(1);
      expect((tokens[0] as any).content).toBe('Line 1\nLine 2');
    });

    it('should handle lazy continuation lines', () => {
      const tokens = tokenize('> Start\ncontinuation');
      expect(tokens).toHaveLength(1);
      expect((tokens[0] as any).content).toContain('continuation');
    });
  });

  describe('Unordered Lists', () => {
    it('should tokenize dash-style list items', () => {
      const tokens = tokenize('- Item 1\n- Item 2\n- Item 3');
      expect(tokens).toHaveLength(1);
      expect(tokens[0].type).toBe(TokenType.UnorderedList);
      expect((tokens[0] as any).items).toHaveLength(3);
    });

    it('should tokenize asterisk-style list items', () => {
      const tokens = tokenize('* Item 1\n* Item 2');
      expect(tokens).toHaveLength(1);
      expect(tokens[0].type).toBe(TokenType.UnorderedList);
    });

    it('should capture item content', () => {
      const tokens = tokenize('- First item\n- Second item');
      expect((tokens[0] as any).items[0].content).toBe('First item');
      expect((tokens[0] as any).items[1].content).toBe('Second item');
    });
  });

  describe('Ordered Lists', () => {
    it('should tokenize numbered list items', () => {
      const tokens = tokenize('1. Item 1\n2. Item 2\n3. Item 3');
      expect(tokens).toHaveLength(1);
      expect(tokens[0].type).toBe(TokenType.OrderedList);
      expect((tokens[0] as any).items).toHaveLength(3);
    });

    it('should capture starting number', () => {
      const tokens = tokenize('1. First\n2. Second');
      expect((tokens[0] as any).items[0].marker).toBe('1');
    });
  });

  describe('Tables', () => {
    it('should tokenize a basic table', () => {
      const input = '| Header 1 | Header 2 |\n| --- | --- |\n| Cell 1 | Cell 2 |';
      const tokens = tokenize(input);
      expect(tokens).toHaveLength(1);
      expect(tokens[0].type).toBe(TokenType.Table);
    });

    it('should capture header and body rows', () => {
      const input = '| A | B |\n| --- | --- |\n| 1 | 2 |\n| 3 | 4 |';
      const tokens = tokenize(input);
      expect((tokens[0] as any).bodyRows).toHaveLength(2);
    });
  });

  describe('Mixed Content', () => {
    it('should handle headings followed by paragraphs', () => {
      const input = '# Title\n\nSome paragraph text.';
      const tokens = tokenize(input);
      expect(tokens).toHaveLength(2);
      expect(tokens[0].type).toBe(TokenType.Heading);
      expect(tokens[1].type).toBe(TokenType.Paragraph);
    });

    it('should handle code blocks between paragraphs', () => {
      const input = 'Before\n\n```\ncode\n```\n\nAfter';
      const tokens = tokenize(input);
      expect(tokens).toHaveLength(3);
      expect(tokens[0].type).toBe(TokenType.Paragraph);
      expect(tokens[1].type).toBe(TokenType.CodeBlock);
      expect(tokens[2].type).toBe(TokenType.Paragraph);
    });
  });
});
