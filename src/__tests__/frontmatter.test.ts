import { parseFrontmatter, hasFrontmatter, serializeFrontmatter } from '../frontmatter';

describe('Frontmatter Parser', () => {
  describe('parseFrontmatter', () => {
    it('should parse basic frontmatter', () => {
      const input = '---\ntitle: Hello World\nauthor: John\n---\n# Content';
      const result = parseFrontmatter(input);
      expect(result.metadata).toEqual({
        title: 'Hello World',
        author: 'John',
      });
      expect(result.content).toBe('# Content');
    });

    it('should handle multiple key-value pairs', () => {
      const input = '---\ntitle: Test\ndate: 2024-01-15\ntags: a, b, c\nlang: en\n---\nBody';
      const result = parseFrontmatter(input);
      expect(result.metadata.title).toBe('Test');
      expect(result.metadata.date).toBe('2024-01-15');
      expect(result.metadata.tags).toBe('a, b, c');
      expect(result.metadata.lang).toBe('en');
    });

    it('should return empty metadata when no frontmatter exists', () => {
      const input = '# Just a heading\n\nSome text';
      const result = parseFrontmatter(input);
      expect(result.metadata).toEqual({});
      expect(result.content).toBe(input);
    });

    it('should handle unclosed frontmatter', () => {
      const input = '---\ntitle: No closing\n# Content';
      const result = parseFrontmatter(input);
      expect(result.metadata).toEqual({});
      expect(result.content).toBe(input);
    });

    it('should skip empty lines in frontmatter', () => {
      const input = '---\ntitle: Test\n\nauthor: Me\n---\nContent';
      const result = parseFrontmatter(input);
      expect(result.metadata.title).toBe('Test');
      expect(result.metadata.author).toBe('Me');
    });

    it('should skip comment lines in frontmatter', () => {
      const input = '---\ntitle: Test\n# This is a comment\nauthor: Me\n---\nContent';
      const result = parseFrontmatter(input);
      expect(Object.keys(result.metadata)).toHaveLength(2);
    });

    it('should handle values with colons', () => {
      const input = '---\nurl: https://example.com:8080\n---\nContent';
      const result = parseFrontmatter(input);
      expect(result.metadata.url).toBe('https://example.com:8080');
    });

    it('should strip leading newlines from content', () => {
      const input = '---\ntitle: Test\n---\n\n\n# Content';
      const result = parseFrontmatter(input);
      expect(result.content).toBe('# Content');
    });

    it('should handle empty document', () => {
      const result = parseFrontmatter('');
      expect(result.metadata).toEqual({});
      expect(result.content).toBe('');
    });
  });

  describe('hasFrontmatter', () => {
    it('should return true when document starts with ---', () => {
      expect(hasFrontmatter('---\ntitle: Test\n---')).toBe(true);
    });

    it('should return false when document does not start with ---', () => {
      expect(hasFrontmatter('# Heading')).toBe(false);
    });

    it('should return false for empty string', () => {
      expect(hasFrontmatter('')).toBe(false);
    });
  });

  describe('serializeFrontmatter', () => {
    it('should serialize metadata to frontmatter format', () => {
      const result = serializeFrontmatter({ title: 'Hello', author: 'Me' });
      expect(result).toBe('---\ntitle: Hello\nauthor: Me\n---');
    });

    it('should handle empty metadata', () => {
      const result = serializeFrontmatter({});
      expect(result).toBe('---\n---');
    });
  });
});
