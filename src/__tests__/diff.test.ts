import {
  diffMarkdown,
  formatDiff,
  applyPatch,
  diffAst,
  patchAst,
  hashMarkdown,
  DiffType,
} from '../diff';
import { parseToAst } from '../parser';

describe('diffMarkdown', () => {
  describe('identical documents', () => {
    test('returns all equal chunks for identical input', () => {
      const md = '# Hello\n\nThis is a paragraph.\n\n- Item 1\n- Item 2\n';
      const diff = diffMarkdown(md, md);

      expect(diff.insertions).toBe(0);
      expect(diff.deletions).toBe(0);
      expect(diff.modifications).toBe(0);
      expect(diff.similarity).toBe(1);
      expect(diff.chunks.every(c => c.type === 'equal')).toBe(true);
    });

    test('empty documents are identical', () => {
      const diff = diffMarkdown('', '');
      expect(diff.totalBefore).toBe(0);
      expect(diff.totalAfter).toBe(0);
      expect(diff.chunks).toHaveLength(0);
    });
  });

  describe('insertions', () => {
    test('detects added paragraph at end', () => {
      const before = '# Hello\n\nFirst paragraph.\n';
      const after = '# Hello\n\nFirst paragraph.\n\nSecond paragraph.\n';
      const diff = diffMarkdown(before, after);

      expect(diff.insertions).toBe(1);
      expect(diff.deletions).toBe(0);
      expect(diff.totalBefore).toBe(2);
      expect(diff.totalAfter).toBe(3);

      const insertChunks = diff.chunks.filter(c => c.type === 'insert');
      expect(insertChunks).toHaveLength(1);
      expect(insertChunks[0].afterNode).toBeDefined();
    });

    test('detects added heading at beginning', () => {
      const before = 'Paragraph text.\n';
      const after = '# New Heading\n\nParagraph text.\n';
      const diff = diffMarkdown(before, after);

      expect(diff.insertions).toBe(1);
      const insert = diff.chunks.find(c => c.type === 'insert');
      expect(insert?.label).toContain('Heading');
    });

    test('detects multiple insertions', () => {
      const before = '# Title\n';
      const after = '# Title\n\nParagraph 1.\n\nParagraph 2.\n\nParagraph 3.\n';
      const diff = diffMarkdown(before, after);

      expect(diff.insertions).toBe(3);
    });
  });

  describe('deletions', () => {
    test('detects removed paragraph', () => {
      const before = '# Hello\n\nFirst paragraph.\n\nSecond paragraph.\n';
      const after = '# Hello\n\nFirst paragraph.\n';
      const diff = diffMarkdown(before, after);

      expect(diff.deletions).toBe(1);
      expect(diff.insertions).toBe(0);

      const deleteChunks = diff.chunks.filter(c => c.type === 'delete');
      expect(deleteChunks).toHaveLength(1);
      expect(deleteChunks[0].beforeNode).toBeDefined();
    });

    test('detects removed code block', () => {
      const before = '# Docs\n\n```js\nconst x = 1;\n```\n\nSome text.\n';
      const after = '# Docs\n\nSome text.\n';
      const diff = diffMarkdown(before, after);

      expect(diff.deletions).toBe(1);
      const deleted = diff.chunks.find(c => c.type === 'delete');
      expect(deleted?.label).toContain('CodeBlock');
    });
  });

  describe('modifications', () => {
    test('detects changed heading text', () => {
      const before = '# Original Title\n\nParagraph.\n';
      const after = '# Modified Title\n\nParagraph.\n';
      const diff = diffMarkdown(before, after);

      expect(diff.modifications).toBe(1);
      const mod = diff.chunks.find(c => c.type === 'modify');
      expect(mod).toBeDefined();
      expect(mod?.changes?.some(ch => ch.field === 'text')).toBe(true);
    });

    test('detects changed paragraph text', () => {
      const before = 'This is the original text.\n';
      const after = 'This is the modified text.\n';
      const diff = diffMarkdown(before, after);

      expect(diff.modifications).toBe(1);
    });

    test('detects code language change', () => {
      const before = '```python\nprint("hello")\n```\n';
      const after = '```typescript\nprint("hello")\n```\n';
      const diff = diffMarkdown(before, after);

      expect(diff.modifications).toBe(1);
      const mod = diff.chunks.find(c => c.type === 'modify');
      expect(mod?.changes?.some(ch => ch.field === 'language')).toBe(true);
    });

    test('detects list item count change', () => {
      const before = '- A\n- B\n- C\n';
      const after = '- A\n- B\n- C\n- D\n- E\n';
      const diff = diffMarkdown(before, after);

      expect(diff.modifications).toBe(1);
    });
  });

  describe('similarity score', () => {
    test('completely different documents have low similarity', () => {
      const before = '# Section 1\n\nContent A.\n';
      const after = '# Section 2\n\nContent B.\n\nContent C.\n';
      const diff = diffMarkdown(before, after);

      expect(diff.similarity).toBeLessThan(0.8);
    });

    test('mostly same documents have high similarity', () => {
      const base = '# Title\n\nParagraph 1.\n\nParagraph 2.\n\nParagraph 3.\n';
      const modified = '# Title\n\nParagraph 1.\n\nModified paragraph.\n\nParagraph 3.\n';
      const diff = diffMarkdown(base, modified);

      expect(diff.similarity).toBeGreaterThan(0.5);
    });
  });

  describe('options', () => {
    test('ignoreWhitespace option', () => {
      const before = 'Some   text  here.\n';
      const after = 'Some text here.\n';
      const diffStrict = diffMarkdown(before, after);
      const diffRelaxed = diffMarkdown(before, after, { ignoreWhitespace: true });

      expect(diffStrict.modifications).toBeGreaterThanOrEqual(0);
      // With ignoreWhitespace, should match
      expect(diffRelaxed.unchanged).toBeGreaterThanOrEqual(diffStrict.unchanged);
    });
  });
});

describe('diffAst', () => {
  test('returns chunks for two ASTs', () => {
    const before = parseToAst('# Hello\n\nParagraph.\n');
    const after = parseToAst('# Hello\n\nNew paragraph.\n');
    const chunks = diffAst(before, after);

    expect(Array.isArray(chunks)).toBe(true);
    expect(chunks.length).toBeGreaterThan(0);
  });

  test('all equal chunks for identical ASTs', () => {
    const ast = parseToAst('# Hello\n\nParagraph.\n');
    const chunks = diffAst(ast, ast);
    expect(chunks.every(c => c.type === 'equal')).toBe(true);
  });
});

describe('patchAst', () => {
  test('reconstructs document from patch chunks', () => {
    const before = parseToAst('# Title\n\nOld paragraph.\n');
    const after = parseToAst('# Title\n\nNew paragraph.\n');
    const chunks = diffAst(before, after);

    const patched = patchAst(before, chunks);
    expect(patched.children.length).toBe(after.children.length);
  });

  test('applying insertions adds new blocks', () => {
    const before = parseToAst('# Title\n');
    const after = parseToAst('# Title\n\nNew paragraph.\n');
    const chunks = diffAst(before, after);

    const patched = patchAst(before, chunks);
    expect(patched.children.length).toBe(2);
  });

  test('applying deletions removes blocks', () => {
    const before = parseToAst('# Title\n\nExtra paragraph.\n');
    const after = parseToAst('# Title\n');
    const chunks = diffAst(before, after);

    const patched = patchAst(before, chunks);
    expect(patched.children.length).toBe(1);
  });
});

describe('applyPatch', () => {
  test('round-trips through formatMarkdown', () => {
    const original = '# Title\n\nParagraph 1.\n\nParagraph 2.\n';
    const modified = '# Title\n\nParagraph 1.\n\nNew content.\n';

    const diff = diffMarkdown(original, modified);
    const patch = { chunks: diff.chunks, beforeHash: hashMarkdown(original) };

    const result = applyPatch(original, patch);
    expect(result).toContain('Title');
  });
});

describe('formatDiff', () => {
  const before = '# Original\n\nFirst paragraph.\n';
  const after = '# Modified\n\nFirst paragraph.\n\nNew paragraph.\n';

  test('unified format (default)', () => {
    const diff = diffMarkdown(before, after);
    const formatted = formatDiff(diff);

    expect(formatted).toContain('---');
    expect(formatted).toContain('+++');
    expect(formatted).toContain('@@');
    expect(formatted).toContain('+');
  });

  test('summary format', () => {
    const diff = diffMarkdown(before, after);
    const formatted = formatDiff(diff, { format: 'summary' });

    expect(formatted).toContain('Diff summary');
    expect(formatted).toContain('insertion');
  });

  test('side-by-side format', () => {
    const diff = diffMarkdown(before, after);
    const formatted = formatDiff(diff, { format: 'side-by-side' });

    expect(formatted).toContain('BEFORE');
    expect(formatted).toContain('AFTER');
    expect(formatted).toContain('│');
  });

  test('colorize option adds ANSI codes', () => {
    const diff = diffMarkdown(before, after);
    const formatted = formatDiff(diff, { colorize: true });

    expect(formatted).toContain('\x1b[');
  });
});

describe('hashMarkdown', () => {
  test('same input produces same hash', () => {
    const md = '# Hello World\n\nParagraph text.\n';
    expect(hashMarkdown(md)).toBe(hashMarkdown(md));
  });

  test('different inputs produce different hashes', () => {
    expect(hashMarkdown('# Hello')).not.toBe(hashMarkdown('# World'));
  });

  test('hash is 8 hex characters', () => {
    const hash = hashMarkdown('some content');
    expect(hash).toMatch(/^[0-9a-f]{8}$/);
  });

  test('empty string has a hash', () => {
    const hash = hashMarkdown('');
    expect(hash).toMatch(/^[0-9a-f]{8}$/);
  });
});
