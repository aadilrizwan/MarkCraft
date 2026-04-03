import { sanitizeHtml, isSafeUrl, isSafeTag, isSafeAttribute } from '../sanitizer';

describe('Sanitizer', () => {
  describe('sanitizeHtml', () => {
    it('should remove script tags', () => {
      const result = sanitizeHtml('<p>Hello</p><script>alert("xss")</script>');
      expect(result).not.toContain('<script');
      expect(result).toContain('<p>Hello</p>');
    });

    it('should remove style tags', () => {
      const result = sanitizeHtml('<style>body{display:none}</style><p>Content</p>');
      expect(result).not.toContain('<style');
      expect(result).toContain('<p>Content</p>');
    });

    it('should remove event handlers', () => {
      const result = sanitizeHtml('<img src="x" onerror="alert(1)">');
      expect(result).not.toContain('onerror');
    });

    it('should remove javascript: URLs in href', () => {
      const result = sanitizeHtml('<a href="javascript:alert(1)">Click</a>');
      expect(result).not.toContain('javascript:');
    });

    it('should remove javascript: URLs in src', () => {
      const result = sanitizeHtml('<img src="javascript:alert(1)">');
      expect(result).not.toContain('javascript:');
    });

    it('should remove data: URLs in src', () => {
      const result = sanitizeHtml('<img src="data:text/html,<script>alert(1)</script>">');
      expect(result).not.toContain('data:');
    });

    it('should preserve safe HTML', () => {
      const safeHtml = '<p>Hello <strong>world</strong></p>';
      expect(sanitizeHtml(safeHtml)).toBe(safeHtml);
    });

    it('should handle multiple script tags', () => {
      const result = sanitizeHtml('<script>a</script>text<script>b</script>');
      expect(result).toBe('text');
    });
  });

  describe('isSafeUrl', () => {
    it('should allow http URLs', () => {
      expect(isSafeUrl('https://example.com')).toBe(true);
      expect(isSafeUrl('http://example.com')).toBe(true);
    });

    it('should allow mailto URLs', () => {
      expect(isSafeUrl('mailto:user@example.com')).toBe(true);
    });

    it('should reject javascript URLs', () => {
      expect(isSafeUrl('javascript:alert(1)')).toBe(false);
    });

    it('should reject data URLs', () => {
      expect(isSafeUrl('data:text/html,<h1>Hi</h1>')).toBe(false);
    });

    it('should allow relative URLs', () => {
      expect(isSafeUrl('/path/to/page')).toBe(true);
      expect(isSafeUrl('./image.png')).toBe(true);
    });
  });

  describe('isSafeTag', () => {
    it('should allow common tags', () => {
      expect(isSafeTag('p')).toBe(true);
      expect(isSafeTag('strong')).toBe(true);
      expect(isSafeTag('a')).toBe(true);
      expect(isSafeTag('img')).toBe(true);
    });

    it('should reject dangerous tags', () => {
      expect(isSafeTag('script')).toBe(false);
      expect(isSafeTag('iframe')).toBe(false);
      expect(isSafeTag('object')).toBe(false);
      expect(isSafeTag('embed')).toBe(false);
    });

    it('should be case-insensitive', () => {
      expect(isSafeTag('P')).toBe(true);
      expect(isSafeTag('SCRIPT')).toBe(false);
    });
  });

  describe('isSafeAttribute', () => {
    it('should allow href on anchor tags', () => {
      expect(isSafeAttribute('a', 'href')).toBe(true);
      expect(isSafeAttribute('a', 'title')).toBe(true);
    });

    it('should allow src on img tags', () => {
      expect(isSafeAttribute('img', 'src')).toBe(true);
      expect(isSafeAttribute('img', 'alt')).toBe(true);
    });

    it('should reject unlisted attributes', () => {
      expect(isSafeAttribute('p', 'onclick')).toBe(false);
      expect(isSafeAttribute('div', 'style')).toBe(false);
    });

    it('should allow class on code elements', () => {
      expect(isSafeAttribute('code', 'class')).toBe(true);
    });
  });
});
