import { resolveOptions, validateOptions, DEFAULT_OPTIONS } from '../options';

describe('Options', () => {
  describe('resolveOptions', () => {
    it('should return defaults when no options provided', () => {
      const opts = resolveOptions();
      expect(opts).toEqual(DEFAULT_OPTIONS);
    });

    it('should merge user options with defaults', () => {
      const opts = resolveOptions({ autolinks: true, headingIds: true });
      expect(opts.autolinks).toBe(true);
      expect(opts.headingIds).toBe(true);
      expect(opts.gfm).toBe(true); // default preserved
    });

    it('should disable GFM features when gfm is false', () => {
      const opts = resolveOptions({ gfm: false });
      expect(opts.strikethrough).toBe(false);
      expect(opts.tables).toBe(false);
      expect(opts.taskLists).toBe(false);
    });

    it('should allow explicit enable of GFM features when gfm is false', () => {
      const opts = resolveOptions({ gfm: false, strikethrough: true });
      expect(opts.strikethrough).toBe(true);
      expect(opts.tables).toBe(false);
    });

    it('should preserve default values for unset options', () => {
      const opts = resolveOptions({ sanitize: false });
      expect(opts.sanitize).toBe(false);
      expect(opts.breaks).toBe('commonmark');
      expect(opts.classPrefix).toBe('mc');
    });
  });

  describe('validateOptions', () => {
    it('should accept valid options', () => {
      expect(() => validateOptions({ breaks: 'gfm' })).not.toThrow();
      expect(() => validateOptions({ breaks: 'commonmark' })).not.toThrow();
    });

    it('should reject invalid breaks value', () => {
      expect(() => validateOptions({ breaks: 'invalid' as any })).toThrow();
    });

    it('should accept valid class prefixes', () => {
      expect(() => validateOptions({ classPrefix: 'mc' })).not.toThrow();
      expect(() => validateOptions({ classPrefix: 'my-prefix' })).not.toThrow();
    });

    it('should reject invalid class prefixes', () => {
      expect(() => validateOptions({ classPrefix: '123bad' })).toThrow();
      expect(() => validateOptions({ classPrefix: '-bad' })).toThrow();
    });

    it('should accept empty options', () => {
      expect(() => validateOptions({})).not.toThrow();
    });
  });

  describe('DEFAULT_OPTIONS', () => {
    it('should have gfm enabled by default', () => {
      expect(DEFAULT_OPTIONS.gfm).toBe(true);
    });

    it('should have sanitize enabled by default', () => {
      expect(DEFAULT_OPTIONS.sanitize).toBe(true);
    });

    it('should use commonmark breaks by default', () => {
      expect(DEFAULT_OPTIONS.breaks).toBe('commonmark');
    });

    it('should have autolinks disabled by default', () => {
      expect(DEFAULT_OPTIONS.autolinks).toBe(false);
    });
  });
});
