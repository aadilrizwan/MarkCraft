// index.ts barrel — verify all re-exported symbols are importable and functional
import * as MC from '../index';

describe('index barrel exports', () => {
  // Core pipeline
  test('exports parse', () => {
    const html = MC.parse('# Hello\n\nParagraph.\n');
    expect(html).toContain('<h1>');
  });

  test('exports parseToAst', () => {
    const ast = MC.parseToAst('# Hello\n');
    expect(ast.type).toBeDefined();
  });

  test('exports renderToHtml', () => {
    const ast = MC.parseToAst('**bold**\n');
    expect(MC.renderToHtml(ast)).toContain('<strong>');
  });

  test('exports tokenize', () => {
    const tokens = MC.tokenize('# Heading\n');
    expect(Array.isArray(tokens)).toBe(true);
    expect(tokens.length).toBeGreaterThan(0);
  });

  // Sanitizer
  test('exports sanitizeHtml', () => {
    expect(MC.sanitizeHtml('<p>ok</p><script>evil()</script>')).not.toContain('<script>');
  });

  test('exports sanitizeHtmlStrict', () => {
    expect(MC.sanitizeHtmlStrict('<p style="color:red">Text</p>')).not.toContain('style=');
  });

  test('exports isSafeUrl', () => {
    expect(MC.isSafeUrl('https://safe.com')).toBe(true);
    expect(MC.isSafeUrl('javascript:evil')).toBe(false);
  });

  test('exports isSafeTag', () => {
    expect(MC.isSafeTag('p')).toBe(true);
    expect(MC.isSafeTag('script')).toBe(false);
  });

  test('exports isSafeAttribute', () => {
    expect(MC.isSafeAttribute('a', 'href')).toBe(true);
    expect(MC.isSafeAttribute('a', 'onclick')).toBe(false);
  });

  test('exports createSanitizer', () => {
    const sanitize = MC.createSanitizer({});
    expect(typeof sanitize('<p>ok</p>')).toBe('string');
  });

  // Renderers
  test('exports renderToText', () => {
    const ast = MC.parseToAst('# Title\n');
    expect(MC.renderToText(ast)).toContain('Title');
  });

  test('exports renderToAnsi', () => {
    const ast = MC.parseToAst('# Title\n');
    expect(MC.renderToAnsi(ast, { colors: false })).toContain('Title');
  });

  test('exports formatMarkdown', () => {
    expect(typeof MC.formatMarkdown).toBe('function');
  });

  test('exports lint', () => {
    expect(typeof MC.lint).toBe('function');
  });

  // Benchmark
  test('exports runBenchmark', () => { expect(typeof MC.runBenchmark).toBe('function'); });
  test('exports formatBenchmarkReport', () => { expect(typeof MC.formatBenchmarkReport).toBe('function'); });
  test('exports compareBenchmarks', () => { expect(typeof MC.compareBenchmarks).toBe('function'); });

  // Diff
  test('exports diffMarkdown', () => {
    const diff = MC.diffMarkdown('# A\n', '# B\n');
    expect(diff).toHaveProperty('chunks');
  });
  test('exports diffAst', () => { expect(typeof MC.diffAst).toBe('function'); });
  test('exports applyPatch', () => { expect(typeof MC.applyPatch).toBe('function'); });
  test('exports formatDiff', () => { expect(typeof MC.formatDiff).toBe('function'); });
  test('exports patchAst', () => { expect(typeof MC.patchAst).toBe('function'); });

  // Export/Import
  test('exports toJson', () => {
    const ast = MC.parseToAst('# Hello\n');
    expect(MC.toJson(ast)).toBeDefined();
  });
  test('exports fromJson', () => { expect(typeof MC.fromJson).toBe('function'); });
  test('exports toMdast', () => { expect(typeof MC.toMdast).toBe('function'); });
  test('exports fromMdast', () => { expect(typeof MC.fromMdast).toBe('function'); });
  test('exports toPandocJson', () => { expect(typeof MC.toPandocJson).toBe('function'); });
  test('exports fromPandocJson', () => { expect(typeof MC.fromPandocJson).toBe('function'); });

  // Highlight
  test('exports highlight', () => {
    expect(typeof MC.highlight).toBe('function');
    const result = MC.highlight('const x = 1;', 'javascript');
    expect(typeof result).toBe('string');
  });

  test('exports getSupportedLanguages', () => {
    const langs = MC.getSupportedLanguages();
    expect(Array.isArray(langs)).toBe(true);
    expect(langs.length).toBeGreaterThan(0);
  });

  // Streaming
  test('exports StreamingParser', () => {
    const parser = new MC.StreamingParser();
    expect(parser).toBeDefined();
  });

  // Spec
  test('exports runSpecSuite', () => { expect(typeof MC.runSpecSuite).toBe('function'); });
  test('exports runSpecSection', () => { expect(typeof MC.runSpecSection).toBe('function'); });
  test('exports formatComplianceReport', () => { expect(typeof MC.formatComplianceReport).toBe('function'); });
  test('exports getSpecSections', () => {
    expect(Array.isArray(MC.getSpecSections())).toBe(true);
  });

  // Visitors
  test('exports walk', () => { expect(typeof MC.walk).toBe('function'); });
  test('exports visit', () => { expect(typeof MC.visit).toBe('function'); });
  test('exports extractText', () => {
    const ast = MC.parseToAst('Hello world.\n');
    expect(MC.extractText(ast)).toContain('Hello world.');
  });
  test('exports findNode', () => { expect(typeof MC.findNode).toBe('function'); });
  test('exports getAstStats', () => {
    const stats = MC.getAstStats(MC.parseToAst('# Hello\n\nParagraph.\n'));
    expect(stats.totalNodes).toBeGreaterThan(0);
  });

  // Options
  test('exports DEFAULT_OPTIONS', () => {
    expect(typeof MC.DEFAULT_OPTIONS.gfm).toBe('boolean');
  });
  test('exports resolveOptions', () => {
    const opts = MC.resolveOptions({ emoji: true });
    expect(opts.emoji).toBe(true);
  });
  test('exports PRESETS', () => {
    expect(MC.PRESETS.github).toBeDefined();
    expect(MC.PRESETS.minimal).toBeDefined();
  });

  // Misc utilities
  test('exports parseFrontmatter', () => { expect(typeof MC.parseFrontmatter).toBe('function'); });
  test('exports replaceEmojiShortcodes', () => {
    expect(typeof MC.replaceEmojiShortcodes('hello :smile:')).toBe('string');
  });
  test('exports generateSlug', () => {
    expect(MC.generateSlug('Hello World')).toBe('hello-world');
  });
  test('exports PluginManager', () => { expect(typeof MC.PluginManager).toBe('function'); });
});
