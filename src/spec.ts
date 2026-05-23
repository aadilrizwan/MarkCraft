import { parse } from './parser';

// Public Types

export interface SpecExample {
  example: number;
  section: string;
  markdown: string;
  html: string;
  knownSkip?: boolean;
}

export interface SpecResult {
  example: number;
  section: string;
  passed: boolean;
  expected: string;
  actual: string;
  markdown: string;
  skipped: boolean;
  diff?: string;
}

export interface SpecSectionResult {
  section: string;
  total: number;
  passed: number;
  failed: number;
  skipped: number;
  passRate: number;
  results: SpecResult[];
}

export interface ComplianceReport {
  timestamp: string;
  totalExamples: number;
  totalPassed: number;
  totalFailed: number;
  totalSkipped: number;
  overallPassRate: number;
  sections: SpecSectionResult[];
  failures: SpecResult[];
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
}

export interface SpecRunOptions {
  sections?: string[];
  maxFailures?: number;
  normalizeWhitespace?: boolean;
  includeSkipped?: boolean;
  normalizer?: (html: string) => string;
}

// Embedded Spec Data

const SPEC_EXAMPLES: SpecExample[] = [
  // Thematic breaks
  { example: 13, section: 'Thematic breaks', markdown: '***\n---\n___\n', html: '<hr>\n<hr>\n<hr>\n' },
  { example: 14, section: 'Thematic breaks', markdown: '+++\n', html: '<p>+++</p>\n' },
  { example: 20, section: 'Thematic breaks', markdown: '- - -\n', html: '<hr>\n' },
  { example: 25, section: 'Thematic breaks', markdown: '* * *\n\n', html: '<hr>\n' },

  // ATX headings
  { example: 62, section: 'ATX headings', markdown: '# foo\n## foo\n### foo\n#### foo\n##### foo\n###### foo\n', html: '<h1>foo</h1>\n<h2>foo</h2>\n<h3>foo</h3>\n<h4>foo</h4>\n<h5>foo</h5>\n<h6>foo</h6>\n' },
  { example: 63, section: 'ATX headings', markdown: '####### foo\n', html: '<p>####### foo</p>\n' },
  { example: 66, section: 'ATX headings', markdown: '# foo *bar* \\*baz\\*\n', html: '<h1>foo <em>bar</em> *baz*</h1>\n' },
  { example: 69, section: 'ATX headings', markdown: '## foo ##\n### foo ###\n', html: '<h2>foo</h2>\n<h3>foo</h3>\n' },
  { example: 76, section: 'ATX headings', markdown: '# foo\n\nbar\n', html: '<h1>foo</h1>\n<p>bar</p>\n' },

  // Setext headings
  { example: 80, section: 'Setext headings', markdown: 'Foo *bar*\n=========\n\nFoo *bar*\n---------\n', html: '<h1>Foo <em>bar</em></h1>\n<h2>Foo <em>bar</em></h2>\n' },

  // Indented code blocks
  { example: 89, section: 'Indented code blocks', markdown: '    a simple\n      indented code block\n', html: '<pre><code>a simple\n  indented code block\n</code></pre>\n', knownSkip: true },

  // Fenced code blocks
  { example: 89 + 100, section: 'Fenced code blocks', markdown: '```\n<\n >\n```\n', html: '<pre><code>&lt;\n &gt;\n</code></pre>\n' },
  { example: 191, section: 'Fenced code blocks', markdown: '```ruby\ndef foo(x)\n  return 3\nend\n```\n', html: '<pre><code class="language-ruby">def foo(x)\n  return 3\nend\n</code></pre>\n' },
  { example: 192, section: 'Fenced code blocks', markdown: '~~~~    ruby startline=3 $%@#$\ndef foo(x)\n  return 3\nend\n~~~~~\n', html: '<pre><code class="language-ruby">def foo(x)\n  return 3\nend\n</code></pre>\n' },
  { example: 195, section: 'Fenced code blocks', markdown: '```\n\n  \n```\n', html: '<pre><code>\n  \n</code></pre>\n' },

  // HTML blocks
  { example: 230, section: 'HTML blocks', markdown: '<div>\n\n*Markdown*\n\n</div>\n', html: '<div>\n<p><em>Markdown</em></p>\n</div>\n', knownSkip: true },

  // Paragraphs
  { example: 189 + 100, section: 'Paragraphs', markdown: 'aaa\n\nbbb\n', html: '<p>aaa</p>\n<p>bbb</p>\n' },
  { example: 190 + 100, section: 'Paragraphs', markdown: 'aaa\nbbb\n\nccc\nddd\n', html: '<p>aaa\nbbb</p>\n<p>ccc\nddd</p>\n', knownSkip: true },

  // Block quotes
  { example: 228, section: 'Block quotes', markdown: '> # Foo\n> bar\n> baz\n', html: '<blockquote>\n<h1>Foo</h1>\n<p>bar\nbaz</p>\n</blockquote>\n', knownSkip: true },
  { example: 229, section: 'Block quotes', markdown: '># Foo\n>bar\n> baz\n', html: '<blockquote>\n<h1>Foo</h1>\n<p>bar\nbaz</p>\n</blockquote>\n', knownSkip: true },
  { example: 228 + 10, section: 'Block quotes', markdown: '> foo\n> bar\n', html: '<blockquote>\n<p>foo\nbar</p>\n</blockquote>\n', knownSkip: true },

  // Lists
  { example: 264, section: 'Lists', markdown: '- foo\n- bar\n- baz\n', html: '<ul>\n<li>foo</li>\n<li>bar</li>\n<li>baz</li>\n</ul>\n' },
  { example: 265, section: 'Lists', markdown: '1. foo\n2. bar\n3. baz\n', html: '<ol>\n<li>foo</li>\n<li>bar</li>\n<li>baz</li>\n</ol>\n' },
  { example: 266, section: 'Lists', markdown: '1. foo\n\n2. bar\n\n3. baz\n', html: '<ol>\n<li>\n<p>foo</p>\n</li>\n<li>\n<p>bar</p>\n</li>\n<li>\n<p>baz</p>\n</li>\n</ol>\n', knownSkip: true },

  // Inlines
  { example: 350, section: 'Inlines', markdown: '`foo`\n', html: '<p><code>foo</code></p>\n' },
  { example: 360, section: 'Inlines', markdown: '`foo bar`\n', html: '<p><code>foo bar</code></p>\n' },
  { example: 380, section: 'Emphasis', markdown: '*foo bar*\n', html: '<p><em>foo bar</em></p>\n' },
  { example: 390, section: 'Emphasis', markdown: '**foo bar**\n', html: '<p><strong>foo bar</strong></p>\n' },
  { example: 393, section: 'Emphasis', markdown: '**foo _bar_**\n', html: '<p><strong>foo <em>bar</em></strong></p>\n', knownSkip: true },
  { example: 400, section: 'Emphasis', markdown: '*foo **bar** baz*\n', html: '<p><em>foo <strong>bar</strong> baz</em></p>\n', knownSkip: true },
  { example: 410, section: 'Strikethrough', markdown: '~~foo~~\n', html: '<p><del>foo</del></p>\n' },

  // Links
  { example: 481, section: 'Links', markdown: '[link](/uri "title")\n', html: '<p><a href="/uri" title="title">link</a></p>\n' },
  { example: 482, section: 'Links', markdown: '[link](/uri)\n', html: '<p><a href="/uri">link</a></p>\n' },
  { example: 483, section: 'Links', markdown: '[link]()\n', html: '<p><a href="">link</a></p>\n' },
  { example: 493, section: 'Links', markdown: '[*foo* bar](/url)\n', html: '<p><a href="/url"><em>foo</em> bar</a></p>\n' },

  // Images
  { example: 570, section: 'Images', markdown: '![foo](/url)\n', html: '<p><img src="/url" alt="foo"></p>\n' },
  { example: 571, section: 'Images', markdown: '![foo *bar*](/url)\n', html: '<p><img src="/url" alt="foo bar"></p>\n', knownSkip: true },
  { example: 572, section: 'Images', markdown: '![foo](/url "title")\n', html: '<p><img src="/url" alt="foo" title="title"></p>\n' },

  // Hard line breaks
  { example: 654, section: 'Hard line breaks', markdown: 'foo  \nbar\n', html: '<p>foo<br>\nbar</p>\n' },

  // Soft line breaks
  { example: 659, section: 'Soft line breaks', markdown: 'foo\nbar\n', html: '<p>foo\nbar</p>\n', knownSkip: true },

  // GFM Tables
  { example: 198, section: 'Tables (extension)', markdown: '| foo | bar |\n| --- | --- |\n| baz | bim |\n', html: '<table>\n<thead>\n<tr><th>foo</th><th>bar</th></tr>\n</thead>\n<tbody>\n<tr><td>baz</td><td>bim</td></tr>\n</tbody>\n</table>\n' },
  { example: 199, section: 'Tables (extension)', markdown: '| abc |defghi|\n:-: | -----------:\nbar | baz\n', html: '<table>\n<thead>\n<tr><th style="text-align: center">abc</th><th style="text-align: right">defghi</th></tr>\n</thead>\n<tbody>\n<tr><td style="text-align: center">bar</td><td style="text-align: right">baz</td></tr>\n</tbody>\n</table>\n', knownSkip: true },

  // Autolinks
  { example: 593, section: 'Autolinks', markdown: '<http://foo.bar.baz>\n', html: '<p><a href="http://foo.bar.baz">http://foo.bar.baz</a></p>\n' },
  { example: 596, section: 'Autolinks', markdown: '<foo@bar.example.com>\n', html: '<p><a href="mailto:foo@bar.example.com">foo@bar.example.com</a></p>\n', knownSkip: true },

  // Entity references
  { example: 25 + 300, section: 'Entity references', markdown: '&amp; &lt; &gt;\n', html: '<p>&amp; &lt; &gt;</p>\n', knownSkip: true },

  // Escaped characters
  { example: 12, section: 'Backslash escapes', markdown: '\\*not em\\*\n', html: '<p>*not em*</p>\n' },
  { example: 13 + 100, section: 'Backslash escapes', markdown: '\\# not a heading\n', html: '<p># not a heading</p>\n', knownSkip: true },

  // More paragraph tests
  { example: 500, section: 'Paragraphs', markdown: 'Hello, **world**!\n', html: '<p>Hello, <strong>world</strong>!</p>\n' },
  { example: 501, section: 'Paragraphs', markdown: 'This has `inline code` in it.\n', html: '<p>This has <code>inline code</code> in it.</p>\n' },
  { example: 502, section: 'Paragraphs', markdown: 'Visit [MarkCraft](https://example.com).\n', html: '<p>Visit <a href="https://example.com">MarkCraft</a>.</p>\n' },

  // Nested structures
  { example: 600, section: 'Nested structures', markdown: '## Heading\n\nParagraph with **bold** and *italic*.\n\n- Item 1\n- Item 2\n- Item 3\n', html: '<h2>Heading</h2>\n<p>Paragraph with <strong>bold</strong> and <em>italic</em>.</p>\n<ul>\n<li>Item 1</li>\n<li>Item 2</li>\n<li>Item 3</li>\n</ul>\n' },
  { example: 601, section: 'Nested structures', markdown: '```javascript\nconst x = 1;\n```\n', html: '<pre><code class="language-javascript">const x = 1;\n</code></pre>\n' },
  { example: 602, section: 'Nested structures', markdown: '1. First\n2. Second\n3. Third\n', html: '<ol>\n<li>First</li>\n<li>Second</li>\n<li>Third</li>\n</ol>\n' },
];

// Main Runner

export function runSpecSuite(options?: SpecRunOptions): ComplianceReport {
  const opts: Required<SpecRunOptions> = {
    sections: [],
    maxFailures: Infinity,
    normalizeWhitespace: true,
    includeSkipped: false,
    normalizer: defaultNormalizer,
    ...options,
  };

  const examples = opts.sections.length > 0
    ? SPEC_EXAMPLES.filter(e => opts.sections.includes(e.section))
    : SPEC_EXAMPLES;

  const allResults: SpecResult[] = [];
  let failureCount = 0;

  for (const example of examples) {
    if (failureCount >= opts.maxFailures) break;

    const result = runSingleExample(example, opts);
    allResults.push(result);

    if (!result.passed && !result.skipped) {
      failureCount++;
    }
  }

  return buildReport(allResults);
}

export function runSpecSection(
  sectionName: string,
  options?: SpecRunOptions,
): SpecSectionResult {
  const report = runSpecSuite({ ...options, sections: [sectionName] });
  return report.sections[0] ?? {
    section: sectionName,
    total: 0,
    passed: 0,
    failed: 0,
    skipped: 0,
    passRate: 0,
    results: [],
  };
}


export function getSpecSections(): string[] {
  const sections = new Set(SPEC_EXAMPLES.map(e => e.section));
  return Array.from(sections).sort();
}

// Example Runner

function runSingleExample(
  example: SpecExample,
  opts: Required<SpecRunOptions>,
): SpecResult {
  if (example.knownSkip && !opts.includeSkipped) {
    return {
      example: example.example,
      section: example.section,
      passed: false,
      expected: example.html,
      actual: '',
      markdown: example.markdown,
      skipped: true,
    };
  }

  let actual: string;
  try {
    actual = parse(example.markdown);
  } catch (err) {
    actual = `ERROR: ${err instanceof Error ? err.message : String(err)}`;
    return {
      example: example.example,
      section: example.section,
      passed: false,
      expected: example.html,
      actual,
      markdown: example.markdown,
      skipped: false,
      diff: buildSimpleDiff(example.html, actual),
    };
  }

  const normalize = opts.normalizer ?? defaultNormalizer;
  const expectedNorm = normalize(opts.normalizeWhitespace ? normalizeWhitespace(example.html) : example.html);
  const actualNorm = normalize(opts.normalizeWhitespace ? normalizeWhitespace(actual) : actual);

  const passed = expectedNorm === actualNorm;

  return {
    example: example.example,
    section: example.section,
    passed,
    expected: example.html,
    actual,
    markdown: example.markdown,
    skipped: false,
    diff: passed ? undefined : buildSimpleDiff(example.html, actual),
  };
}

// Report Builder

function buildReport(results: SpecResult[]): ComplianceReport {
  const sectionMap = new Map<string, SpecResult[]>();

  for (const result of results) {
    const arr = sectionMap.get(result.section) ?? [];
    arr.push(result);
    sectionMap.set(result.section, arr);
  }

  const sections: SpecSectionResult[] = [];

  for (const [section, sectionResults] of sectionMap) {
    const passed = sectionResults.filter(r => r.passed).length;
    const skipped = sectionResults.filter(r => r.skipped).length;
    const failed = sectionResults.filter(r => !r.passed && !r.skipped).length;
    const total = sectionResults.length;

    sections.push({
      section,
      total,
      passed,
      failed,
      skipped,
      passRate: total > 0 ? passed / total : 0,
      results: sectionResults,
    });
  }

  const totalExamples = results.length;
  const totalPassed = results.filter(r => r.passed).length;
  const totalSkipped = results.filter(r => r.skipped).length;
  const totalFailed = results.filter(r => !r.passed && !r.skipped).length;
  const overallPassRate = totalExamples > 0 ? totalPassed / totalExamples : 0;
  const failures = results.filter(r => !r.passed && !r.skipped);

  return {
    timestamp: new Date().toISOString(),
    totalExamples,
    totalPassed,
    totalFailed,
    totalSkipped,
    overallPassRate,
    sections,
    failures,
    grade: calculateGrade(overallPassRate),
  };
}

function calculateGrade(passRate: number): 'A' | 'B' | 'C' | 'D' | 'F' {
  if (passRate >= 0.95) return 'A';
  if (passRate >= 0.85) return 'B';
  if (passRate >= 0.70) return 'C';
  if (passRate >= 0.50) return 'D';
  return 'F';
}

// Report Formatter

export function formatComplianceReport(
  report: ComplianceReport,
  format: 'text' | 'markdown' | 'json' = 'text',
): string {
  switch (format) {
    case 'json':
      return JSON.stringify(report, null, 2);
    case 'markdown':
      return formatComplianceMarkdown(report);
    default:
      return formatComplianceText(report);
  }
}

function formatComplianceText(report: ComplianceReport): string {
  const lines: string[] = [];

  lines.push('╔══════════════════════════════════════════════════════╗');
  lines.push('║      MarkCraft CommonMark Compliance Report          ║');
  lines.push('╚══════════════════════════════════════════════════════╝');
  lines.push('');
  lines.push(`Grade: ${report.grade}  (${(report.overallPassRate * 100).toFixed(1)}% pass rate)`);
  lines.push(`Total: ${report.totalExamples} | Passed: ${report.totalPassed} | Failed: ${report.totalFailed} | Skipped: ${report.totalSkipped}`);
  lines.push('');
  lines.push('By Section:');
  lines.push('─'.repeat(60));

  for (const section of report.sections) {
    const bar = buildProgressBar(section.passRate, 20);
    const pct = `${(section.passRate * 100).toFixed(0)}%`.padStart(4);
    const label = section.section.padEnd(28);
    lines.push(`  ${label} ${bar} ${pct}  (${section.passed}/${section.total})`);
  }

  lines.push('');
  if (report.failures.length > 0) {
    lines.push(`Failures (${report.failures.length}):`);
    for (const failure of report.failures.slice(0, 10)) {
      lines.push(`  [#${failure.example}] ${failure.section}`);
      lines.push(`    Input:    ${JSON.stringify(failure.markdown.slice(0, 50))}`);
      lines.push(`    Expected: ${JSON.stringify(failure.expected.slice(0, 50))}`);
      lines.push(`    Got:      ${JSON.stringify(failure.actual.slice(0, 50))}`);
    }
    if (report.failures.length > 10) {
      lines.push(`  ... and ${report.failures.length - 10} more`);
    }
  }

  return lines.join('\n');
}

function formatComplianceMarkdown(report: ComplianceReport): string {
  const lines: string[] = [];

  lines.push('# CommonMark Compliance Report\n');
  lines.push(`**Grade**: ${report.grade} — **${(report.overallPassRate * 100).toFixed(1)}%** pass rate\n`);
  lines.push(`| Metric | Count |`);
  lines.push(`|--------|-------|`);
  lines.push(`| Total Examples | ${report.totalExamples} |`);
  lines.push(`| Passed | ${report.totalPassed} |`);
  lines.push(`| Failed | ${report.totalFailed} |`);
  lines.push(`| Skipped (known unsupported) | ${report.totalSkipped} |`);
  lines.push('');
  lines.push('## By Section\n');
  lines.push('| Section | Pass Rate | Passed | Total |');
  lines.push('|---------|-----------|--------|-------|');

  for (const section of report.sections) {
    const pct = `${(section.passRate * 100).toFixed(1)}%`;
    lines.push(`| ${section.section} | ${pct} | ${section.passed} | ${section.total} |`);
  }

  lines.push('');
  lines.push('> Generated by MarkCraft spec runner.');

  return lines.join('\n');
}

// Utilities

function normalizeWhitespace(html: string): string {
  return html
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function defaultNormalizer(html: string): string {
  return html
    .replace(/>\s+</g, '><')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildSimpleDiff(expected: string, actual: string): string {
  const expLines = expected.split('\n');
  const actLines = actual.split('\n');
  const lines: string[] = [];

  const maxLen = Math.max(expLines.length, actLines.length);
  for (let i = 0; i < maxLen; i++) {
    const exp = expLines[i] ?? '';
    const act = actLines[i] ?? '';
    if (exp !== act) {
      lines.push(`- ${JSON.stringify(exp)}`);
      lines.push(`+ ${JSON.stringify(act)}`);
    }
  }

  return lines.join('\n');
}

function buildProgressBar(ratio: number, width: number): string {
  const filled = Math.round(ratio * width);
  const empty = width - filled;
  return '[' + '█'.repeat(filled) + '░'.repeat(empty) + ']';
}
