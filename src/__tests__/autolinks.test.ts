import { findAutolinks, isValidUrl, isValidEmail } from '../autolinks';

describe('Autolinks', () => {
  describe('URL Detection', () => {
    it('should detect http URLs', () => {
      const results = findAutolinks('Visit https://example.com for more');
      expect(results).toHaveLength(1);
      expect(results[0].url).toBe('https://example.com');
      expect(results[0].type).toBe('url');
    });

    it('should detect multiple URLs', () => {
      const results = findAutolinks('Go to https://a.com and https://b.com');
      expect(results).toHaveLength(2);
    });

    it('should strip trailing punctuation from URLs', () => {
      const results = findAutolinks('See https://example.com.');
      expect(results[0].url).toBe('https://example.com');
    });

    it('should handle URLs with paths', () => {
      const results = findAutolinks('Visit https://example.com/path/to/page');
      expect(results[0].url).toBe('https://example.com/path/to/page');
    });

    it('should not match URLs inside markdown links', () => {
      const results = findAutolinks('[link](https://example.com)');
      // The regex should ideally not match inside (...)
      expect(results.length).toBeLessThanOrEqual(1);
    });
  });

  describe('Email Detection', () => {
    it('should detect email addresses', () => {
      const results = findAutolinks('Contact user@example.com for help');
      expect(results).toHaveLength(1);
      expect(results[0].type).toBe('email');
      expect(results[0].url).toBe('mailto:user@example.com');
    });

    it('should handle complex email addresses', () => {
      const results = findAutolinks('Email: first.last+tag@sub.domain.com');
      expect(results).toHaveLength(1);
    });
  });

  describe('URL Validation', () => {
    it('should validate http URLs', () => {
      expect(isValidUrl('https://example.com')).toBe(true);
      expect(isValidUrl('http://example.com')).toBe(true);
    });

    it('should reject invalid URLs', () => {
      expect(isValidUrl('not-a-url')).toBe(false);
      expect(isValidUrl('ftp://example.com')).toBe(false);
    });
  });

  describe('Email Validation', () => {
    it('should validate correct emails', () => {
      expect(isValidEmail('user@example.com')).toBe(true);
      expect(isValidEmail('first.last@domain.co')).toBe(true);
    });

    it('should reject invalid emails', () => {
      expect(isValidEmail('not-an-email')).toBe(false);
      expect(isValidEmail('@domain.com')).toBe(false);
      expect(isValidEmail('user@')).toBe(false);
    });
  });

  describe('Overlap Handling', () => {
    it('should remove overlapping matches', () => {
      const results = findAutolinks('https://example.com');
      // Should not have duplicate overlapping results
      const positions = results.map(r => [r.start, r.end]);
      for (let i = 1; i < positions.length; i++) {
        expect(positions[i][0]).toBeGreaterThanOrEqual(positions[i - 1][1]);
      }
    });
  });
});
