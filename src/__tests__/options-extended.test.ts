import {
  resolveOptions,
  resolvePreset,
  mergeOptions,
  validateOptions,
  serializeOptions,
  deserializeOptions,
  getOptionDescriptions,
  DEFAULT_OPTIONS,
  PRESETS,
} from '../options';

describe('resolveOptions', () => {
  test('returns defaults when called with no args', () => {
    const opts = resolveOptions();
    expect(opts).toMatchObject(DEFAULT_OPTIONS);
  });

  test('merges user options over defaults', () => {
    const opts = resolveOptions({ emoji: true, highlight: true });
    expect(opts.emoji).toBe(true);
    expect(opts.highlight).toBe(true);
    expect(opts.gfm).toBe(true);
  });

  test('gfm: false disables strikethrough/tables/taskLists/autolinks if not explicitly set', () => {
    const opts = resolveOptions({ gfm: false });
    expect(opts.strikethrough).toBe(false);
    expect(opts.tables).toBe(false);
    expect(opts.taskLists).toBe(false);
    expect(opts.autolinks).toBe(false);
  });

  test('gfm: false respects explicit overrides', () => {
    const opts = resolveOptions({ gfm: false, strikethrough: true });
    expect(opts.strikethrough).toBe(true); 
    expect(opts.tables).toBe(false);       
  });
});

describe('resolvePreset', () => {
  test('resolves strict preset', () => {
    const opts = resolvePreset('strict');
    expect(opts.gfm).toBe(false);
    expect(opts.tables).toBe(false);
    expect(opts.sanitize).toBe(true);
  });

  test('resolves github preset', () => {
    const opts = resolvePreset('github');
    expect(opts.gfm).toBe(true);
    expect(opts.autolinks).toBe(true);
    expect(opts.headingIds).toBe(true);
    expect(opts.emoji).toBe(true);
  });

  test('resolves blog preset', () => {
    const opts = resolvePreset('blog');
    expect(opts.frontmatter).toBe(true);
    expect(opts.highlight).toBe(true);
    expect(opts.externalLinks).toBe(true);
  });

  test('resolves email preset', () => {
    const opts = resolvePreset('email');
    expect(opts.gfm).toBe(false);
    expect(opts.tables).toBe(true);
  });

  test('resolves minimal preset', () => {
    const opts = resolvePreset('minimal');
    expect(opts.sanitize).toBe(false);
    expect(opts.gfm).toBe(false);
  });

  test('overrides are applied on top of preset', () => {
    const opts = resolvePreset('strict', { emoji: true, highlight: true });
    expect(opts.emoji).toBe(true);
    expect(opts.highlight).toBe(true);
    expect(opts.gfm).toBe(false); // preset value preserved
  });
});

describe('mergeOptions', () => {
  test('returns merged object', () => {
    const base = { gfm: true, emoji: false };
    const override = { emoji: true, highlight: true };
    const merged = mergeOptions(base, override);
    expect(merged.gfm).toBe(true);
    expect(merged.emoji).toBe(true);
    expect(merged.highlight).toBe(true);
  });

  test('override wins for overlapping keys', () => {
    const merged = mergeOptions({ gfm: true }, { gfm: false });
    expect(merged.gfm).toBe(false);
  });

  test('does not mutate base', () => {
    const base = { gfm: true };
    mergeOptions(base, { gfm: false });
    expect(base.gfm).toBe(true);
  });
});

describe('validateOptions', () => {
  test('accepts valid gfm breaks value', () => {
    expect(() => validateOptions({ breaks: 'gfm' })).not.toThrow();
    expect(() => validateOptions({ breaks: 'commonmark' })).not.toThrow();
  });

  test('rejects invalid breaks value', () => {
    expect(() => validateOptions({ breaks: 'invalid' as any })).toThrow(/Invalid breaks/);
  });

  test('accepts valid classPrefix', () => {
    expect(() => validateOptions({ classPrefix: 'mc' })).not.toThrow();
    expect(() => validateOptions({ classPrefix: 'my-prefix' })).not.toThrow();
  });

  test('rejects invalid classPrefix', () => {
    expect(() => validateOptions({ classPrefix: '123bad' })).toThrow(/Invalid classPrefix/);
    expect(() => validateOptions({ classPrefix: '-bad' })).toThrow(/Invalid classPrefix/);
  });

  test('accepts valid maxHeadingDepth', () => {
    for (let d = 1; d <= 6; d++) {
      expect(() => validateOptions({ maxHeadingDepth: d })).not.toThrow();
    }
  });

  test('rejects maxHeadingDepth out of range', () => {
    expect(() => validateOptions({ maxHeadingDepth: 0 })).toThrow(/Invalid maxHeadingDepth/);
    expect(() => validateOptions({ maxHeadingDepth: 7 })).toThrow(/Invalid maxHeadingDepth/);
  });

  test('rejects non-integer maxHeadingDepth', () => {
    expect(() => validateOptions({ maxHeadingDepth: 2.5 })).toThrow(/Invalid maxHeadingDepth/);
  });

  test('accepts valid highlightTheme values', () => {
    const themes = ['github', 'dracula', 'monokai', 'nord', 'solarized'] as const;
    for (const t of themes) {
      expect(() => validateOptions({ highlightTheme: t })).not.toThrow();
    }
  });

  test('rejects invalid highlightTheme', () => {
    expect(() => validateOptions({ highlightTheme: 'rainbow' as any })).toThrow(/Invalid highlightTheme/);
  });

  test('accepts valid baseUrl', () => {
    expect(() => validateOptions({ baseUrl: 'https://example.com' })).not.toThrow();
    expect(() => validateOptions({ baseUrl: '' })).not.toThrow();
  });

  test('rejects invalid baseUrl', () => {
    expect(() => validateOptions({ baseUrl: 'not-a-url' })).toThrow(/Invalid baseUrl/);
  });

  test('accepts empty options without throwing', () => {
    expect(() => validateOptions({})).not.toThrow();
  });
});

describe('serializeOptions', () => {
  test('returns a plain object copy', () => {
    const opts = { gfm: true, emoji: false };
    const result = serializeOptions(opts);
    expect(result).toEqual(opts);
    expect(result).not.toBe(opts);
  });

  test('preserves all option keys', () => {
    const opts = { gfm: true, highlight: true, classPrefix: 'mc', maxHeadingDepth: 4 };
    const result = serializeOptions(opts);
    expect(result.gfm).toBe(true);
    expect(result.highlight).toBe(true);
    expect(result.classPrefix).toBe('mc');
    expect(result.maxHeadingDepth).toBe(4);
  });
});

describe('deserializeOptions', () => {
  test('deserializes boolean fields', () => {
    const opts = deserializeOptions({ gfm: true, emoji: false, highlight: true });
    expect(opts.gfm).toBe(true);
    expect(opts.emoji).toBe(false);
    expect(opts.highlight).toBe(true);
  });

  test('deserializes breaks field', () => {
    const opts = deserializeOptions({ breaks: 'gfm' });
    expect(opts.breaks).toBe('gfm');
  });

  test('rejects invalid breaks in deserialize', () => {
    expect(() => deserializeOptions({ breaks: 'bad' })).toThrow();
  });

  test('deserializes classPrefix', () => {
    const opts = deserializeOptions({ classPrefix: 'mc' });
    expect(opts.classPrefix).toBe('mc');
  });

  test('rejects non-string classPrefix', () => {
    expect(() => deserializeOptions({ classPrefix: 123 })).toThrow(/classPrefix/);
  });

  test('deserializes baseUrl', () => {
    const opts = deserializeOptions({ baseUrl: 'https://example.com' });
    expect(opts.baseUrl).toBe('https://example.com');
  });

  test('rejects non-string baseUrl', () => {
    expect(() => deserializeOptions({ baseUrl: 42 })).toThrow(/baseUrl/);
  });

  test('deserializes maxHeadingDepth', () => {
    const opts = deserializeOptions({ maxHeadingDepth: 3 });
    expect(opts.maxHeadingDepth).toBe(3);
  });

  test('rejects non-number maxHeadingDepth', () => {
    expect(() => deserializeOptions({ maxHeadingDepth: 'three' })).toThrow(/maxHeadingDepth/);
  });

  test('deserializes highlightTheme', () => {
    const opts = deserializeOptions({ highlightTheme: 'dracula' });
    expect(opts.highlightTheme).toBe('dracula');
  });

  test('rejects non-boolean boolean field', () => {
    expect(() => deserializeOptions({ gfm: 'yes' })).toThrow(/gfm.*boolean/);
  });

  test('returns empty object for empty input', () => {
    const opts = deserializeOptions({});
    expect(Object.keys(opts)).toHaveLength(0);
  });
});

describe('getOptionDescriptions', () => {
  test('returns descriptions for all known option keys', () => {
    const desc = getOptionDescriptions();
    const keys = Object.keys(DEFAULT_OPTIONS) as (keyof typeof DEFAULT_OPTIONS)[];
    for (const key of keys) {
      expect(desc[key]).toBeDefined();
      expect(typeof desc[key]).toBe('string');
      expect(desc[key].length).toBeGreaterThan(0);
    }
  });
});

describe('PRESETS object', () => {
  test('all five presets are defined', () => {
    expect(PRESETS.strict).toBeDefined();
    expect(PRESETS.github).toBeDefined();
    expect(PRESETS.blog).toBeDefined();
    expect(PRESETS.email).toBeDefined();
    expect(PRESETS.minimal).toBeDefined();
  });
});
