export default function DiffPage() {
  return (
    <>
      <h1>Diff &amp; Patch</h1>
      <p>
        MarkCraft's <code>diff</code> module compares two Markdown documents at the
        structural (AST) level rather than doing naive line-by-line text diffing. This
        produces more semantically meaningful diffs — a heading text change is reported
        as a heading <em>mutation</em>, not a deletion + insertion of raw text lines.
      </p>

      <div className="callout info">
        <p className="callout-title">💡 Why AST-level diffing?</p>
        <p>
          Traditional text-based diffing treats every line as equivalent. AST-level
          diffing understands document structure, so it can tell you "heading H2 text
          changed" rather than "-&gt; text deleted, +&gt; text inserted".
        </p>
      </div>

      <h2>Installation</h2>
      <pre><code>{`import { diffMarkdown, formatDiff, applyPatch } from 'markcraft';`}</code></pre>

      <h2 id="diffMarkdown">diffMarkdown()</h2>
      <div className="api-method">
        <div className="api-method-header">
          <span className="api-method-name">
            diffMarkdown(before: string, after: string, options?: DiffOptions): MarkdownDiff
          </span>
          <span className="api-method-badge">Core</span>
        </div>
        <p>Compare two Markdown strings and return a structured diff.</p>
        <pre><code>{`import { diffMarkdown } from 'markcraft';

const diff = diffMarkdown(
  '# Hello\\n\\nOriginal paragraph.',
  '# Hello\\n\\nModified paragraph.\\n\\nNew paragraph.',
);

console.log(diff.insertions);    // 1
console.log(diff.modifications); // 1
console.log(diff.similarity);    // 0.33...`}</code></pre>

        <dl className="api-params">
          <dt>before</dt>
          <dd><code>string</code> — The original Markdown</dd>
          <dt>after</dt>
          <dd><code>string</code> — The modified Markdown</dd>
          <dt>options</dt>
          <dd><code>DiffOptions</code> (optional) — Comparison options</dd>
          <dt>Returns</dt>
          <dd><code>MarkdownDiff</code> — Structured diff result</dd>
        </dl>
      </div>

      <h2 id="formatDiff">formatDiff()</h2>
      <div className="api-method">
        <div className="api-method-header">
          <span className="api-method-name">
            formatDiff(diff: MarkdownDiff, options?: DiffOptions): string
          </span>
          <span className="api-method-badge">Formatter</span>
        </div>
        <p>Render a diff as a human-readable string in unified, side-by-side, or summary format.</p>
        <pre><code>{`const diff = diffMarkdown(before, after);

// Unified format (default)
console.log(formatDiff(diff));

// Side-by-side format
console.log(formatDiff(diff, { format: 'side-by-side' }));

// Summary only
console.log(formatDiff(diff, { format: 'summary' }));

// With ANSI colors for terminal
console.log(formatDiff(diff, { colorize: true }));`}</code></pre>
      </div>

      <h2 id="applyPatch">applyPatch()</h2>
      <div className="api-method">
        <div className="api-method-header">
          <span className="api-method-name">
            applyPatch(original: string, patch: MarkdownPatch): string
          </span>
          <span className="api-method-badge">Patch</span>
        </div>
        <p>Apply a patch to a Markdown string and return the resulting Markdown.</p>
        <pre><code>{`import { diffMarkdown, applyPatch, hashMarkdown } from 'markcraft';

const original = '# Title\\n\\nOld paragraph.';
const modified = '# Title\\n\\nNew paragraph.';

const diff = diffMarkdown(original, modified);
const patch = { chunks: diff.chunks, beforeHash: hashMarkdown(original) };

const result = applyPatch(original, patch);
// result === '# Title\\n\\nNew paragraph.\\n'`}</code></pre>
      </div>

      <h2>DiffOptions</h2>
      <table>
        <thead>
          <tr>
            <th>Option</th>
            <th>Type</th>
            <th>Default</th>
            <th>Description</th>
          </tr>
        </thead>
        <tbody>
          <tr><td><code>ignoreWhitespace</code></td><td><code>boolean</code></td><td><code>false</code></td><td>Ignore whitespace-only differences</td></tr>
          <tr><td><code>trackHeadingLevelChanges</code></td><td><code>boolean</code></td><td><code>true</code></td><td>Treat heading level changes as modifications</td></tr>
          <tr><td><code>trackListOrderChanges</code></td><td><code>boolean</code></td><td><code>false</code></td><td>Treat list order changes as modifications</td></tr>
          <tr><td><code>format</code></td><td><code>'unified' | 'side-by-side' | 'summary'</code></td><td><code>'unified'</code></td><td>Output format for formatDiff()</td></tr>
          <tr><td><code>colorize</code></td><td><code>boolean</code></td><td><code>false</code></td><td>Add ANSI color codes to output</td></tr>
        </tbody>
      </table>

      <h2>MarkdownDiff Structure</h2>
      <pre><code>{`interface MarkdownDiff {
  chunks: DiffChunk[];     // Individual change chunks
  insertions: number;      // Count of inserted blocks
  deletions: number;       // Count of deleted blocks
  modifications: number;   // Count of modified blocks
  unchanged: number;       // Count of unchanged blocks
  totalBefore: number;     // Total blocks in before document
  totalAfter: number;      // Total blocks in after document
  similarity: number;      // 0-1 similarity score
}`}</code></pre>

      <h2>DiffChunk Structure</h2>
      <p>Each chunk in <code>diff.chunks</code> represents one block-level change:</p>
      <pre><code>{`interface DiffChunk {
  type: 'equal' | 'insert' | 'delete' | 'modify';
  beforeIndex?: number;   // Index in before document
  afterIndex?: number;    // Index in after document
  beforeNode?: BlockNode; // Node from before document
  afterNode?: BlockNode;  // Node from after document
  label: string;          // Human-readable description
  changes?: FieldChange[]; // Sub-field changes for 'modify'
}

interface FieldChange {
  field: string; // e.g. 'text', 'level', 'language'
  before: string;
  after: string;
}`}</code></pre>

      <h2>Low-Level: diffAst / patchAst</h2>
      <p>
        For direct AST manipulation, use the lower-level <code>diffAst()</code> and
        <code>patchAst()</code> functions:
      </p>
      <pre><code>{`import { diffAst, patchAst, parseToAst } from 'markcraft';

const before = parseToAst('# Hello\\n\\nParagraph.');
const after = parseToAst('# Hello\\n\\nNew paragraph.');

const chunks = diffAst(before, after);
const patched = patchAst(before, chunks);`}</code></pre>
    </>
  );
}
