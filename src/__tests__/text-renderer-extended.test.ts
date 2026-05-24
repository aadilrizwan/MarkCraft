import { parseToAst } from '../parser';
import { renderToText, renderToAnsi } from '../text-renderer';
import { DocumentNode } from '../types';

function parse(md: string): DocumentNode {
  return parseToAst(md);
}


describe('renderToText', () => {
  test('renders headings with underlines', () => {
    const doc = parse('# Big Title\n## Subtitle\n### H3\n');
    const text = renderToText(doc);
    expect(text).toContain('Big Title');
    expect(text).toContain('='.repeat('Big Title'.length));  // h1 underline
    expect(text).toContain('-'.repeat('Subtitle'.length));  // h2 underline
    expect(text).toContain('H3'); // h3 no underline
  });

  test('uppercaseHeadings option works', () => {
    const doc = parse('# hello\n');
    const text = renderToText(doc, { uppercaseHeadings: true });
    expect(text).toContain('HELLO');
  });

  test('renders paragraphs', () => {
    const doc = parse('Simple paragraph text.\n');
    const text = renderToText(doc);
    expect(text).toContain('Simple paragraph text.');
  });

  test('wraps long paragraph text at wrapWidth', () => {
    const long = 'word '.repeat(30).trim();
    const doc = parse(long + '\n');
    const text = renderToText(doc, { wrapWidth: 40 });
    const lines = text.split('\n');
    expect(lines.some(l => l.length <= 40)).toBe(true);
  });

  test('disables wrapping when wrapWidth is 0', () => {
    const doc = parse('Short text.\n');
    const text = renderToText(doc, { wrapWidth: 0 });
    expect(text).toContain('Short text.');
  });

  test('renders unordered list with bullet', () => {
    const doc = parse('- Alpha\n- Beta\n- Gamma\n');
    const text = renderToText(doc);
    expect(text).toContain('Alpha');
    expect(text).toContain('Beta');
    expect(text).toContain('•');
  });

  test('renders ordered list with numbers', () => {
    const doc = parse('1. First\n2. Second\n3. Third\n');
    const text = renderToText(doc);
    expect(text).toContain('1.');
    expect(text).toContain('2.');
    expect(text).toContain('First');
  });

  test('custom bulletChar option', () => {
    const doc = parse('- Item\n');
    const text = renderToText(doc, { bulletChar: '*' });
    expect(text).toContain('* Item');
  });

  test('renders horizontal rule', () => {
    const doc = parse('---\n');
    const text = renderToText(doc, { hrChar: '-', hrWidth: 10 });
    expect(text).toContain('----------');
  });

  test('renders code block with border', () => {
    const doc = parse('```python\nprint("hello")\n```\n');
    const text = renderToText(doc);
    expect(text).toContain('┌');
    expect(text).toContain('┘');
    expect(text).toContain('python');
    expect(text).toContain('print("hello")');
  });

  test('renders code block without language', () => {
    const doc = parse('```\nraw code\n```\n');
    const text = renderToText(doc);
    expect(text).toContain('┌');
    expect(text).toContain('raw code');
  });

  test('renders blockquote with pipe prefix', () => {
    const doc = parse('> Quoted text here.\n');
    const text = renderToText(doc);
    expect(text).toContain('│');
    expect(text).toContain('Quoted text');
  });

  test('renders table with borders', () => {
    const doc = parse('| Name | Age |\n|------|-----|\n| Alice | 30 |\n| Bob | 25 |\n');
    const text = renderToText(doc);
    expect(text).toContain('Name');
    expect(text).toContain('Alice');
    expect(text).toContain('│');
  });

  test('renders inline emphasis', () => {
    const doc = parse('**bold** and *italic* and `code`.\n');
    const text = renderToText(doc);
    expect(text).toContain('bold');
    expect(text).toContain('italic');
    expect(text).toContain('code');
  });

  test('renders links with URL when showUrls is true', () => {
    const doc = parse('[Click here](https://example.com)\n');
    const text = renderToText(doc, { showUrls: true });
    expect(text).toContain('Click here');
    expect(text).toContain('https://example.com');
  });

  test('hides URL when showUrls is false', () => {
    const doc = parse('[Click here](https://example.com)\n');
    const text = renderToText(doc, { showUrls: false });
    expect(text).toContain('Click here');
    expect(text).not.toContain('https://example.com');
  });

  test('renders image alt when showImageAlt is true', () => {
    const doc = parse('![cat photo](cat.jpg)\n');
    const text = renderToText(doc, { showImageAlt: true });
    expect(text).toContain('cat photo');
  });

  test('hides image when showImageAlt is false', () => {
    const doc = parse('![cat photo](cat.jpg)\n');
    const text = renderToText(doc, { showImageAlt: false });
    expect(text).not.toContain('cat photo');
  });

  test('returns empty string for empty document', () => {
    const doc = parse('');
    const text = renderToText(doc);
    expect(text).toBe('');
  });
});


describe('renderToAnsi', () => {
  test('returns a non-empty string', () => {
    const doc = parse('# Hello\n\nParagraph.\n');
    const ansi = renderToAnsi(doc);
    expect(typeof ansi).toBe('string');
    expect(ansi.length).toBeGreaterThan(0);
  });

  test('includes ANSI escape codes when colors is true', () => {
    const doc = parse('# Title\n');
    const ansi = renderToAnsi(doc, { colors: true });
    expect(ansi).toContain('\x1b[');
  });

  test('does NOT include ANSI codes when colors is false', () => {
    const doc = parse('# Title\n\nParagraph.\n');
    const ansi = renderToAnsi(doc, { colors: false });
    expect(ansi).not.toContain('\x1b[');
    expect(ansi).toContain('Title');
  });

  test('renders each heading level', () => {
    const doc = parse('# H1\n## H2\n### H3\n');
    const ansi = renderToAnsi(doc, { colors: false });
    // colors:false → plain text only, no # prefix
    expect(ansi).toContain('H1');
    expect(ansi).toContain('H2');
    expect(ansi).toContain('H3');
  });

  test('renders paragraph text', () => {
    const doc = parse('Hello world.\n');
    const ansi = renderToAnsi(doc, { colors: false });
    expect(ansi).toContain('Hello world.');
  });

  test('renders unordered list', () => {
    const doc = parse('- Alpha\n- Beta\n');
    const ansi = renderToAnsi(doc, { colors: false });
    expect(ansi).toContain('Alpha');
    expect(ansi).toContain('Beta');
    expect(ansi).toContain('•');
  });

  test('renders ordered list', () => {
    const doc = parse('1. First\n2. Second\n');
    const ansi = renderToAnsi(doc, { colors: false });
    expect(ansi).toContain('First');
    expect(ansi).toContain('1.');
  });

  test('renders code block', () => {
    const doc = parse('```js\nconst x = 1;\n```\n');
    const ansi = renderToAnsi(doc, { colors: false });
    expect(ansi).toContain('const x = 1;');
    expect(ansi).toContain('js');
  });

  test('renders code block without language', () => {
    const doc = parse('```\nraw\n```\n');
    const ansi = renderToAnsi(doc, { colors: false });
    expect(ansi).toContain('raw');
  });

  test('renders horizontal rule', () => {
    const doc = parse('---\n');
    const ansi = renderToAnsi(doc, { colors: false, hrChar: '─', hrWidth: 20 });
    expect(ansi).toContain('─'.repeat(20));
  });

  test('renders horizontal rule with colors', () => {
    const doc = parse('---\n');
    const ansi = renderToAnsi(doc, { colors: true });
    expect(ansi).toContain('\x1b[');
  });

  test('renders blockquote', () => {
    const doc = parse('> Wise words.\n');
    const ansi = renderToAnsi(doc, { colors: false });
    expect(ansi).toContain('│');
    expect(ansi).toContain('Wise words.');
  });

  test('renders blockquote with color bar', () => {
    const doc = parse('> Wise words.\n');
    const ansi = renderToAnsi(doc, { colors: true });
    expect(ansi).toContain('▎');
  });

  test('renders table', () => {
    const doc = parse('| A | B |\n|---|---|\n| 1 | 2 |\n');
    const ansi = renderToAnsi(doc, { colors: false });
    expect(ansi).toContain('A');
    expect(ansi).toContain('B');
    expect(ansi).toContain('┌');
  });

  test('renders table with colors', () => {
    const doc = parse('| A | B |\n|---|---|\n| 1 | 2 |\n');
    const ansi = renderToAnsi(doc, { colors: true });
    expect(ansi).toContain('\x1b[');
    expect(ansi).toContain('A');
  });

  test('renders strong inline with ANSI bold', () => {
    const doc = parse('**bold text**\n');
    const ansi = renderToAnsi(doc, { colors: true });
    expect(ansi).toContain('\x1b[1m'); // ANSI bold
  });

  test('renders emphasis inline with ANSI italic', () => {
    const doc = parse('*italic text*\n');
    const ansi = renderToAnsi(doc, { colors: true });
    expect(ansi).toContain('\x1b[3m'); // ANSI italic
  });

  test('renders strikethrough with ANSI', () => {
    const doc = parse('~~struck~~\n');
    const ansi = renderToAnsi(doc, { colors: true });
    expect(ansi).toContain('\x1b[9m'); // ANSI strikethrough
  });

  test('renders inline code with background', () => {
    const doc = parse('Use `console.log`.\n');
    const ansi = renderToAnsi(doc, { colors: true });
    expect(ansi).toContain('console.log');
    expect(ansi).toContain('\x1b[100m'); // BG_GRAY
  });

  test('renders link with underline and URL', () => {
    const doc = parse('[Visit](https://example.com)\n');
    const ansi = renderToAnsi(doc, { colors: true, showUrls: true });
    expect(ansi).toContain('\x1b[4m'); // underline
    expect(ansi).toContain('https://example.com');
  });

  test('renders image alt text', () => {
    const doc = parse('![Photo](photo.jpg)\n');
    const ansi = renderToAnsi(doc, { colors: false });
    expect(ansi).toContain('Photo');
  });

  test('ends with newline', () => {
    const doc = parse('# Title\n');
    const ansi = renderToAnsi(doc);
    expect(ansi.endsWith('\n')).toBe(true);
  });

  test('empty document returns only newline', () => {
    const doc = parse('');
    const ansi = renderToAnsi(doc);
    expect(ansi).toBe('\n');
  });
});
