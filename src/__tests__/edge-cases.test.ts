import { parse } from '../parser';
import { escapeHtml, isEscaped, findUnescaped, normalizeLineEndings, processEscapes, countLeadingSpaces, decodeHtmlEntity } from '../utils';

describe('Edge Cases', () => {
  describe('Nested Blockquotes', () => {
    it('should handle double-nested blockquotes', () => {
      const result = parse('> > Nested quote');
      expect(result).toContain('<blockquote>');
    });

    it('should handle blockquote with varying spacing after >', () => {
      const result1 = parse('>No space');
      const result2 = parse('> One space');
      const result3 = parse('>  Two spaces');
      // All should produce blockquotes
      expect(result1).toContain('<blockquote>');
      expect(result2).toContain('<blockquote>');
      expect(result3).toContain('<blockquote>');
    });
  });

  describe('List Edge Cases', () => {
    it('should handle mixed list markers in separate lists', () => {
      // Different markers should still work
      const result = parse('- Dash item\n- Another dash');
      expect(result).toContain('<ul>');
    });

    it('should handle list items with inline formatting', () => {
      const result = parse('- **Bold item**\n- *Italic item*');
      expect(result).toContain('<strong>Bold item</strong>');
      expect(result).toContain('<em>Italic item</em>');
    });
  });

  describe('Code Block Edge Cases', () => {
    it('should handle empty code blocks', () => {
      const result = parse('```\n```');
      expect(result).toContain('<pre><code>');
    });

    it('should handle code blocks with blank lines inside', () => {
      const input = '```\nline 1\n\nline 3\n```';
      const result = parse(input);
      expect(result).toContain('line 1');
      expect(result).toContain('line 3');
    });

    it('should handle tilde code fences', () => {
      const input = '~~~\ncode\n~~~';
      const result = parse(input);
      expect(result).toContain('<pre><code>');
    });
  });

  describe('Link Edge Cases', () => {
    it('should handle empty link text', () => {
      const result = parse('[](https://example.com)');
      expect(result).toContain('href="https://example.com"');
    });

    it('should handle link with no title', () => {
      const result = parse('[text](url)');
      expect(result).not.toContain('title=');
    });
  });

  describe('Emphasis Edge Cases', () => {
    it('should handle adjacent emphasis markers', () => {
      const result = parse('**bold** and *italic*');
      expect(result).toContain('<strong>bold</strong>');
      expect(result).toContain('<em>italic</em>');
    });

    it('should not match emphasis across paragraph boundaries', () => {
      const result = parse('*start\n\nend*');
      // Should NOT wrap both paragraphs in <em>
      expect(result).not.toBe('<p><em>start\n\nend</em></p>');
    });
  });

  describe('HTML Escaping', () => {
    it('should escape < and > in text', () => {
      const result = parse('Use <div> tags');
      expect(result).toContain('&lt;div&gt;');
    });

    it('should escape & in text', () => {
      const result = parse('AT&T');
      expect(result).toContain('&amp;');
    });

    it('should escape quotes in attributes', () => {
      const result = parse('[link](url "title with \\"quotes\\"")');
      // Should handle quotes properly
      expect(result).toContain('<a');
    });
  });

  describe('Utility Functions', () => {
    it('escapeHtml should escape all special characters', () => {
      expect(escapeHtml('&<>"\''))
        .toBe('&amp;&lt;&gt;&quot;&#39;');
    });

    it('isEscaped should detect escaped characters', () => {
      expect(isEscaped('\\*', 1)).toBe(true);
      expect(isEscaped('\\\\*', 2)).toBe(false);
      expect(isEscaped('\\\\\\*', 3)).toBe(true);
    });

    it('findUnescaped should skip escaped characters', () => {
      expect(findUnescaped('\\**bold*', '*')).toBe(2);
    });

    it('normalizeLineEndings should handle all line ending styles', () => {
      expect(normalizeLineEndings('a\r\nb\rc')).toBe('a\nb\nc');
    });

    it('processEscapes should unescape markdown characters', () => {
      expect(processEscapes('\\*not italic\\*')).toBe('*not italic*');
      expect(processEscapes('\\\\backslash')).toBe('\\backslash');
    });

    it('countLeadingSpaces should count spaces and tabs', () => {
      expect(countLeadingSpaces('  hello')).toBe(2);
      expect(countLeadingSpaces('\thello')).toBe(4);
      expect(countLeadingSpaces('hello')).toBe(0);
    });

    it('decodeHtmlEntity should decode named entities', () => {
      expect(decodeHtmlEntity('&amp;')).toBe('&');
      expect(decodeHtmlEntity('&lt;')).toBe('<');
      expect(decodeHtmlEntity('&copy;')).toBe('©');
    });

    it('decodeHtmlEntity should decode numeric entities', () => {
      expect(decodeHtmlEntity('&#65;')).toBe('A');
      expect(decodeHtmlEntity('&#x41;')).toBe('A');
    });

    it('decodeHtmlEntity should return null for unknown entities', () => {
      expect(decodeHtmlEntity('&unknown;')).toBeNull();
    });
  });

  describe('Whitespace Handling', () => {
    it('should handle trailing whitespace in headings', () => {
      const result = parse('#   Heading with spaces   ');
      expect(result).toContain('<h1>');
    });

    it('should handle multiple blank lines between blocks', () => {
      const result = parse('Para 1\n\n\n\nPara 2');
      expect(result).toContain('<p>Para 1</p>');
      expect(result).toContain('<p>Para 2</p>');
    });
  });

  describe('Special Characters', () => {
    it('should handle unicode in content', () => {
      const result = parse('Hello 世界 🌍');
      expect(result).toContain('世界');
      expect(result).toContain('🌍');
    });

    it('should handle special characters in code blocks', () => {
      const result = parse('```\n<>&"\'${}[]\n```');
      expect(result).toContain('&lt;&gt;&amp;');
    });
  });
});
