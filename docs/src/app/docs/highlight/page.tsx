export default function HighlightPage() {
  return (
    <>
      <h1>Syntax Highlighting</h1>
      <p>
        MarkCraft ships with a built-in syntax highlighter that requires zero external
        dependencies. It uses regex-based tokenizer grammars to produce HTML spans or
        ANSI terminal escape codes for 10 languages.
      </p>

      <h2>Quick Start</h2>
      <pre><code>{`import { parse } from 'markcraft';
import { createHighlightPlugin } from 'markcraft';

const html = parse(markdown, {
  plugins: [createHighlightPlugin({ theme: 'github' })],
});`}</code></pre>

      <h2>Supported Languages</h2>
      <table>
        <thead>
          <tr><th>Language</th><th>Aliases</th></tr>
        </thead>
        <tbody>
          <tr><td>JavaScript</td><td><code>js</code>, <code>jsx</code>, <code>mjs</code></td></tr>
          <tr><td>TypeScript</td><td><code>ts</code>, <code>tsx</code></td></tr>
          <tr><td>Python</td><td><code>py</code>, <code>pyw</code></td></tr>
          <tr><td>JSON</td><td><code>jsonc</code></td></tr>
          <tr><td>HTML</td><td><code>htm</code>, <code>xml</code>, <code>svg</code></td></tr>
          <tr><td>CSS</td><td><code>scss</code>, <code>sass</code>, <code>less</code></td></tr>
          <tr><td>Rust</td><td><code>rs</code></td></tr>
          <tr><td>Go</td><td><code>golang</code></td></tr>
          <tr><td>Bash</td><td><code>sh</code>, <code>zsh</code>, <code>shell</code></td></tr>
          <tr><td>Markdown</td><td><code>md</code></td></tr>
        </tbody>
      </table>

      <h2>Built-in Themes</h2>
      <table>
        <thead>
          <tr><th>Theme</th><th>Style</th></tr>
        </thead>
        <tbody>
          <tr><td><code>github</code></td><td>Light, blue/red palette — default</td></tr>
          <tr><td><code>dracula</code></td><td>Dark, purple/pink palette</td></tr>
          <tr><td><code>monokai</code></td><td>Dark, classic editor theme</td></tr>
          <tr><td><code>nord</code></td><td>Dark, cool arctic colors</td></tr>
          <tr><td><code>solarized</code></td><td>Warm, carefully balanced palette</td></tr>
        </tbody>
      </table>

      <h2 id="highlight">highlight()</h2>
      <div className="api-method">
        <div className="api-method-header">
          <span className="api-method-name">highlight(code: string, language: string, options?: HighlightOptions): string</span>
          <span className="api-method-badge">Core</span>
        </div>
        <p>Tokenize and render code to an HTML string with syntax highlighting spans.</p>
        <pre><code>{`import { highlight } from 'markcraft';

const html = highlight('const x = 42;', 'javascript');
// Returns:
// '<span class="hljs-keyword">const</span> x = <span class="hljs-number">42</span>;'

const htmlWrapped = highlight('const x = 42;', 'javascript', { wrapInPre: true });
// Returns: '<pre><code class="hljs">...</code></pre>'`}</code></pre>
      </div>

      <h2 id="tokenizeCode">tokenizeCode()</h2>
      <div className="api-method">
        <div className="api-method-header">
          <span className="api-method-name">tokenizeCode(code: string, language: string): HighlightToken[]</span>
          <span className="api-method-badge">Low-level</span>
        </div>
        <p>Tokenize code without rendering. Useful for custom renderers.</p>
        <pre><code>{`import { tokenizeCode } from 'markcraft';

const tokens = tokenizeCode('const x = 42;', 'javascript');
// Returns:
// [
//   { kind: 'keyword', value: 'const', start: 0, end: 5 },
//   { kind: 'plain', value: ' x = ', start: 5, end: 10 },
//   { kind: 'number', value: '42', start: 10, end: 12 },
//   { kind: 'punctuation', value: ';', start: 12, end: 13 },
// ]`}</code></pre>
      </div>

      <h2 id="createHighlightPlugin">createHighlightPlugin()</h2>
      <div className="api-method">
        <div className="api-method-header">
          <span className="api-method-name">createHighlightPlugin(options?: HighlightOptions): Plugin</span>
          <span className="api-method-badge">Plugin</span>
        </div>
        <p>
          Create a MarkCraft plugin that automatically highlights all fenced code blocks
          during the postprocess phase. The language is taken from the code fence marker.
        </p>
        <pre><code>{`import { parse } from 'markcraft';
import { createHighlightPlugin } from 'markcraft';

const highlightPlugin = createHighlightPlugin({
  theme: 'dracula',
  classPrefix: 'hl',
  wrapInPre: false, // MarkCraft already wraps in <pre><code>
});

// Now code blocks get syntax highlighting automatically
const html = parse(mdWithCodeBlocks, { plugins: [highlightPlugin] });`}</code></pre>
      </div>

      <h2 id="registerLanguage">Custom Languages</h2>
      <pre><code>{`import { registerLanguage, highlight } from 'markcraft';

registerLanguage('mylang', {
  name: 'mylang',
  aliases: ['ml'],
  rules: [
    { name: 'keyword', kind: 'keyword', pattern: /\\b(BEGIN|END|IF|THEN|ELSE)\\b/ },
    { name: 'string', kind: 'string', pattern: /"(?:[^"\\\\]|\\\\.)*"/ },
    { name: 'comment', kind: 'comment', pattern: /--[^\\n]*/ },
  ],
});

const html = highlight('BEGIN IF x THEN END', 'mylang');`}</code></pre>

      <h2>ANSI Terminal Output</h2>
      <pre><code>{`import { highlight } from 'markcraft';

// Output with ANSI color codes (for terminal display)
const ansi = highlight('const x = 1;', 'javascript', { ansi: true });
process.stdout.write(ansi);`}</code></pre>

      <h2>Line Highlighting</h2>
      <pre><code>{`import { highlight } from 'markcraft';

// Highlight lines 2 and 5 with a <mark> element
const html = highlight(code, 'python', {
  highlightLines: [2, 5],
  classPrefix: 'hljs',
});`}</code></pre>

      <h2>Token Kinds</h2>
      <p>The following token kinds are produced by the tokenizer and can be styled with CSS:</p>
      <pre><code>{`.hljs-keyword   { color: #cf222e; }
.hljs-string    { color: #0a3069; }
.hljs-number    { color: #0550ae; }
.hljs-comment   { color: #6e7781; }
.hljs-operator  { color: #24292f; }
.hljs-type      { color: #953800; }
.hljs-builtin   { color: #0550ae; }
.hljs-function  { color: #8250df; }
.hljs-class     { color: #953800; }
.hljs-constant  { color: #0550ae; }
.hljs-decorator { color: #8250df; }
.hljs-tag       { color: #116329; }
.hljs-attribute { color: #0550ae; }
.hljs-property  { color: #0550ae; }
.hljs-selector  { color: #953800; }`}</code></pre>
    </>
  );
}
