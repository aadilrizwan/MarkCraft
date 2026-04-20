import { replaceEmojiShortcodes, isEmojiShortcode, getEmoji, listEmojiShortcodes, searchEmoji } from '../emoji';

describe('Emoji', () => {
  describe('replaceEmojiShortcodes', () => {
    it('should replace known shortcodes', () => {
      expect(replaceEmojiShortcodes(':smile:')).toBe('😄');
      expect(replaceEmojiShortcodes(':heart:')).toBe('❤️');
      expect(replaceEmojiShortcodes(':rocket:')).toBe('🚀');
    });

    it('should replace multiple shortcodes in a string', () => {
      const result = replaceEmojiShortcodes('Hello :smile: World :heart:');
      expect(result).toBe('Hello 😄 World ❤️');
    });

    it('should leave unknown shortcodes unchanged', () => {
      expect(replaceEmojiShortcodes(':unknown_code:')).toBe(':unknown_code:');
    });

    it('should handle text with no shortcodes', () => {
      const text = 'Hello World';
      expect(replaceEmojiShortcodes(text)).toBe(text);
    });

    it('should handle empty string', () => {
      expect(replaceEmojiShortcodes('')).toBe('');
    });

    it('should replace thumbsup aliases', () => {
      expect(replaceEmojiShortcodes(':thumbsup:')).toBe('👍');
      expect(replaceEmojiShortcodes(':+1:')).toBe('👍');
    });

    it('should replace status indicators', () => {
      expect(replaceEmojiShortcodes(':white_check_mark:')).toBe('✅');
      expect(replaceEmojiShortcodes(':x:')).toBe('❌');
      expect(replaceEmojiShortcodes(':warning:')).toBe('⚠️');
    });
  });

  describe('isEmojiShortcode', () => {
    it('should return true for valid shortcodes', () => {
      expect(isEmojiShortcode(':smile:')).toBe(true);
      expect(isEmojiShortcode('smile')).toBe(true);
    });

    it('should return false for invalid shortcodes', () => {
      expect(isEmojiShortcode(':not_real:')).toBe(false);
      expect(isEmojiShortcode('fake')).toBe(false);
    });
  });

  describe('getEmoji', () => {
    it('should return emoji for valid shortcode', () => {
      expect(getEmoji(':fire:')).toBe('🔥');
      expect(getEmoji('fire')).toBe('🔥');
    });

    it('should return null for unknown shortcode', () => {
      expect(getEmoji(':unknown:')).toBeNull();
    });
  });

  describe('listEmojiShortcodes', () => {
    it('should return an array of shortcode strings', () => {
      const codes = listEmojiShortcodes();
      expect(Array.isArray(codes)).toBe(true);
      expect(codes.length).toBeGreaterThan(100);
      expect(codes).toContain('smile');
      expect(codes).toContain('heart');
    });
  });

  describe('searchEmoji', () => {
    it('should find emoji matching a query', () => {
      const results = searchEmoji('heart');
      expect(results.length).toBeGreaterThan(0);
      expect(results.some(r => r.shortcode === 'heart')).toBe(true);
    });

    it('should return empty for no matches', () => {
      const results = searchEmoji('zzzznonexistent');
      expect(results).toHaveLength(0);
    });

    it('should be case-insensitive', () => {
      const results = searchEmoji('SMILE');
      expect(results.length).toBeGreaterThan(0);
    });
  });
});
