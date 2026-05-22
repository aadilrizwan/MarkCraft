import {
  highlight,
  tokenizeCode,
  renderHighlighted,
  createHighlightPlugin,
  getSupportedLanguages,
  registerLanguage,
  HighlightToken,
} from '../highlight';

describe('tokenizeCode', () => {
  describe('JavaScript', () => {
    test('tokenizes keywords', () => {
      const tokens = tokenizeCode('const x = 42;', 'javascript');
      const kwTokens = tokens.filter(t => t.kind === 'keyword');
      expect(kwTokens.length).toBeGreaterThan(0);
      expect(kwTokens[0].value).toBe('const');
    });

    test('tokenizes string literals', () => {
      const tokens = tokenizeCode("const s = 'hello';", 'javascript');
      const strTokens = tokens.filter(t => t.kind === 'string');
      expect(strTokens.some(t => t.value.includes('hello'))).toBe(true);
    });

    test('tokenizes double-quoted strings', () => {
      const tokens = tokenizeCode('const s = "world";', 'javascript');
      const strTokens = tokens.filter(t => t.kind === 'string');
      expect(strTokens.length).toBeGreaterThan(0);
    });

    test('tokenizes numeric literals', () => {
      const tokens = tokenizeCode('const n = 42;', 'javascript');
      const numTokens = tokens.filter(t => t.kind === 'number');
      expect(numTokens.length).toBeGreaterThan(0);
      expect(numTokens[0].value).toBe('42');
    });

    test('tokenizes line comments', () => {
      const tokens = tokenizeCode('// this is a comment\n', 'javascript');
      const commentTokens = tokens.filter(t => t.kind === 'comment');
      expect(commentTokens.length).toBeGreaterThan(0);
    });

    test('tokenizes block comments', () => {
      const tokens = tokenizeCode('/* block */\n', 'javascript');
      const commentTokens = tokens.filter(t => t.kind === 'comment');
      expect(commentTokens.length).toBeGreaterThan(0);
    });

    test('tokenizes template literals', () => {
      const tokens = tokenizeCode('const t = `hello ${name}`;', 'javascript');
      const strTokens = tokens.filter(t => t.kind === 'string');
      expect(strTokens.length).toBeGreaterThan(0);
    });

    test('covers all characters (no gaps)', () => {
      const code = 'const x = 42;';
      const tokens = tokenizeCode(code, 'javascript');
      const covered = tokens.reduce((sum, t) => sum + t.value.length, 0);
      expect(covered).toBe(code.length);
    });
  });

  describe('TypeScript', () => {
    test('tokenizes type annotations', () => {
      const tokens = tokenizeCode('const x: number = 42;', 'typescript');
      const typeTokens = tokens.filter(t => t.kind === 'type' || t.kind === 'keyword');
      expect(typeTokens.length).toBeGreaterThan(0);
    });

    test('tokenizes interface keyword', () => {
      const tokens = tokenizeCode('interface Foo {}', 'typescript');
      const typeTokens = tokens.filter(t => t.kind === 'type' && t.value === 'interface');
      expect(typeTokens.length).toBeGreaterThan(0);
    });

    test('tokenizes decorators', () => {
      const tokens = tokenizeCode('@Component({}) class Foo {}', 'typescript');
      const decorators = tokens.filter(t => t.kind === 'decorator');
      expect(decorators.length).toBeGreaterThan(0);
    });

    test('handles alias ts', () => {
      const tokens = tokenizeCode('const x = 1;', 'ts');
      expect(tokens.length).toBeGreaterThan(0);
    });
  });

  describe('Python', () => {
    test('tokenizes def keyword', () => {
      const tokens = tokenizeCode('def foo():', 'python');
      const kwTokens = tokens.filter(t => t.kind === 'keyword' && t.value === 'def');
      expect(kwTokens.length).toBeGreaterThan(0);
    });

    test('tokenizes Python comments', () => {
      const tokens = tokenizeCode('# comment\n', 'python');
      const comments = tokens.filter(t => t.kind === 'comment');
      expect(comments.length).toBeGreaterThan(0);
    });

    test('tokenizes builtins', () => {
      const tokens = tokenizeCode('print(len(xs))', 'python');
      const builtins = tokens.filter(t => t.kind === 'builtin');
      expect(builtins.length).toBeGreaterThan(0);
    });

    test('tokenizes True/False/None constants', () => {
      const tokens = tokenizeCode('x = True\ny = False\nz = None', 'python');
      const constants = tokens.filter(t => t.kind === 'constant');
      expect(constants.length).toBeGreaterThan(0);
    });

    test('tokenizes triple-quoted strings', () => {
      const tokens = tokenizeCode('"""docstring"""', 'python');
      const strings = tokens.filter(t => t.kind === 'string');
      expect(strings.length).toBeGreaterThan(0);
    });

    test('handles alias py', () => {
      const tokens = tokenizeCode('x = 1', 'py');
      expect(tokens.length).toBeGreaterThan(0);
    });
  });

  describe('JSON', () => {
    test('tokenizes string keys', () => {
      const tokens = tokenizeCode('{"key": "value"}', 'json');
      const strings = tokens.filter(t => t.kind === 'string');
      expect(strings.length).toBeGreaterThanOrEqual(2);
    });

    test('tokenizes true/false/null constants', () => {
      const tokens = tokenizeCode('{"a": true, "b": false, "c": null}', 'json');
      const constants = tokens.filter(t => t.kind === 'constant');
      expect(constants.length).toBeGreaterThan(0);
    });

    test('tokenizes numbers', () => {
      const tokens = tokenizeCode('{"n": 42}', 'json');
      const numbers = tokens.filter(t => t.kind === 'number');
      expect(numbers.length).toBeGreaterThan(0);
    });
  });

  describe('Go', () => {
    test('tokenizes Go keywords', () => {
      const tokens = tokenizeCode('func main() {}', 'go');
      const kw = tokens.filter(t => t.kind === 'keyword' && t.value === 'func');
      expect(kw.length).toBeGreaterThan(0);
    });

    test('tokenizes Go builtins', () => {
      const tokens = tokenizeCode('len(xs)', 'go');
      const builtins = tokens.filter(t => t.kind === 'builtin');
      expect(builtins.length).toBeGreaterThan(0);
    });
  });

  describe('Rust', () => {
    test('tokenizes Rust keywords', () => {
      const tokens = tokenizeCode('fn main() {}', 'rust');
      const kw = tokens.filter(t => t.kind === 'keyword' && t.value === 'fn');
      expect(kw.length).toBeGreaterThan(0);
    });

    test('tokenizes lifetime annotations', () => {
      const tokens = tokenizeCode("fn foo<'a>(x: &'a str) {}", 'rust');
      const lifetimes = tokens.filter(t => t.kind === 'type' && t.value.startsWith("'"));
      expect(lifetimes.length).toBeGreaterThan(0);
    });
  });

  describe('Unknown language', () => {
    test('returns single plain token for unknown language', () => {
      const code = 'some code here';
      const tokens = tokenizeCode(code, 'nonexistent-language');
      expect(tokens).toHaveLength(1);
      expect(tokens[0].kind).toBe('plain');
      expect(tokens[0].value).toBe(code);
    });
  });

  describe('Token structure', () => {
    test('tokens have correct start/end positions', () => {
      const code = 'const x = 1;';
      const tokens = tokenizeCode(code, 'javascript');

      let pos = 0;
      for (const token of tokens) {
        expect(token.start).toBe(pos);
        expect(token.end).toBe(pos + token.value.length);
        pos += token.value.length;
      }
    });

    test('token start <= end', () => {
      const tokens = tokenizeCode('function foo() { return 42; }', 'javascript');
      for (const token of tokens) {
        expect(token.start).toBeLessThanOrEqual(token.end);
      }
    });
  });
});

describe('renderHighlighted', () => {
  test('wraps tokens in HTML spans with class names', () => {
    const tokens: HighlightToken[] = [
      { kind: 'keyword', value: 'const', start: 0, end: 5 },
      { kind: 'plain', value: ' x = ', start: 5, end: 10 },
      { kind: 'number', value: '42', start: 10, end: 12 },
    ];

    const html = renderHighlighted(tokens);
    expect(html).toContain('class="hljs-keyword"');
    expect(html).toContain('class="hljs-number"');
    expect(html).toContain('const');
    expect(html).toContain('42');
  });

  test('plain tokens have no span wrapper', () => {
    const tokens: HighlightToken[] = [
      { kind: 'plain', value: 'plain text', start: 0, end: 10 },
    ];
    const html = renderHighlighted(tokens);
    expect(html).not.toContain('<span');
    expect(html).toBe('plain text');
  });

  test('custom class prefix', () => {
    const tokens: HighlightToken[] = [
      { kind: 'keyword', value: 'const', start: 0, end: 5 },
    ];
    const html = renderHighlighted(tokens, { classPrefix: 'hl' });
    expect(html).toContain('class="hl-keyword"');
  });

  test('wraps in pre/code when wrapInPre is true', () => {
    const tokens: HighlightToken[] = [
      { kind: 'plain', value: 'code', start: 0, end: 4 },
    ];
    const html = renderHighlighted(tokens, { wrapInPre: true });
    expect(html).toContain('<pre>');
    expect(html).toContain('<code');
  });

  test('ANSI output uses escape codes', () => {
    const tokens: HighlightToken[] = [
      { kind: 'keyword', value: 'const', start: 0, end: 5 },
    ];
    const ansi = renderHighlighted(tokens, { ansi: true });
    expect(ansi).toContain('\x1b[');
    expect(ansi).toContain('const');
  });

  test('escapes HTML entities in values', () => {
    const tokens: HighlightToken[] = [
      { kind: 'plain', value: '<script>', start: 0, end: 8 },
    ];
    const html = renderHighlighted(tokens);
    expect(html).toContain('&lt;script&gt;');
    expect(html).not.toContain('<script>');
  });
});

describe('highlight', () => {
  test('produces HTML output by default', () => {
    const html = highlight('const x = 1;', 'javascript');
    expect(html).toContain('const');
    expect(typeof html).toBe('string');
  });

  test('handles multi-line code', () => {
    const code = 'const x = 1;\nconst y = 2;\nreturn x + y;';
    const html = highlight(code, 'javascript');
    expect(html).toContain('const');
    expect(html).toContain('return');
  });

  test('handles empty code', () => {
    const html = highlight('', 'javascript');
    expect(html).toBe('');
  });

  test('handles unknown language gracefully', () => {
    const html = highlight('some code', 'unknownlang');
    expect(html).toBe('some code');
  });

  test('produces ANSI output when ansi is true', () => {
    const ansi = highlight('const x = 1;', 'javascript', { ansi: true });
    expect(ansi).toContain('\x1b[');
  });

  test('highlights line numbers when highlightLines is set', () => {
    const code = 'line 1\nline 2\nline 3';
    const html = highlight(code, 'bash', { highlightLines: [2] });
    expect(html).toContain('mark');
  });
});

describe('createHighlightPlugin', () => {
  test('returns a plugin object', () => {
    const plugin = createHighlightPlugin();
    expect(plugin).toBeDefined();
    expect(plugin.name).toBe('syntax-highlight');
    expect(plugin.hooks).toBeDefined();
    expect(plugin.hooks.postprocess).toBeDefined();
  });

  test('plugin postprocesses HTML code blocks', () => {
    const plugin = createHighlightPlugin();
    const input = '<pre><code class="language-javascript">const x = 1;</code></pre>';
    const output = plugin.hooks.postprocess!(input);

    expect(output).toContain('language-javascript');
    expect(output).toContain('hljs');
  });

  test('plugin leaves non-code blocks unchanged', () => {
    const plugin = createHighlightPlugin();
    const input = '<p>regular paragraph</p>';
    const output = plugin.hooks.postprocess!(input);

    expect(output).toBe(input);
  });

  test('plugin with custom classPrefix', () => {
    const plugin = createHighlightPlugin({ classPrefix: 'my' });
    const input = '<pre><code class="language-python">x = 1</code></pre>';
    const output = plugin.hooks.postprocess!(input);

    expect(output).toContain('my');
  });
});

describe('getSupportedLanguages', () => {
  test('returns an array of language names', () => {
    const languages = getSupportedLanguages();
    expect(Array.isArray(languages)).toBe(true);
    expect(languages.length).toBeGreaterThan(0);
  });

  test('includes core languages', () => {
    const languages = getSupportedLanguages();
    expect(languages).toContain('javascript');
    expect(languages).toContain('typescript');
    expect(languages).toContain('python');
    expect(languages).toContain('go');
    expect(languages).toContain('rust');
    expect(languages).toContain('json');
    expect(languages).toContain('html');
    expect(languages).toContain('css');
    expect(languages).toContain('bash');
  });

  test('includes aliases', () => {
    const languages = getSupportedLanguages();
    expect(languages).toContain('js');
    expect(languages).toContain('ts');
    expect(languages).toContain('py');
    expect(languages).toContain('sh');
  });

  test('is sorted alphabetically', () => {
    const languages = getSupportedLanguages();
    const sorted = [...languages].sort();
    expect(languages).toEqual(sorted);
  });
});

describe('registerLanguage', () => {
  test('registers a new language', () => {
    registerLanguage('mylang', {
      name: 'mylang',
      rules: [
        { name: 'keyword', kind: 'keyword', pattern: /\bFOO\b/ },
      ],
    });

    const languages = getSupportedLanguages();
    expect(languages).toContain('mylang');
  });

  test('registered language tokenizes correctly', () => {
    registerLanguage('testlang', {
      name: 'testlang',
      rules: [
        { name: 'keyword', kind: 'keyword', pattern: /\bSPECIAL\b/ },
      ],
    });

    const tokens = tokenizeCode('SPECIAL word', 'testlang');
    const kw = tokens.filter(t => t.kind === 'keyword');
    expect(kw.length).toBeGreaterThan(0);
    expect(kw[0].value).toBe('SPECIAL');
  });

  test('registered language aliases are accessible', () => {
    registerLanguage('aliasedlang', {
      name: 'aliasedlang',
      aliases: ['al', 'alas'],
      rules: [
        { name: 'kw', kind: 'keyword', pattern: /\bBEGIN\b/ },
      ],
    });

    const languages = getSupportedLanguages();
    expect(languages).toContain('al');
    expect(languages).toContain('alas');
  });
});
