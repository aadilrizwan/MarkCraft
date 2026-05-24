export default function ExportPage() {
  return (
    <>
      <h1>Export Formats</h1>
      <p>
        MarkCraft can convert its internal AST to and from three widely-used interchange
        formats. This enables interoperability with the broader Markdown and document
        processing ecosystem.
      </p>

      <h2>Supported Formats</h2>
      <table>
        <thead>
          <tr><th>Format</th><th>Functions</th><th>Use Case</th></tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>MarkCraft JSON</strong></td>
            <td><code>toJson()</code> / <code>fromJson()</code></td>
            <td>Serialization, caching, API responses</td>
          </tr>
          <tr>
            <td><strong>MDAST</strong></td>
            <td><code>toMdast()</code> / <code>fromMdast()</code></td>
            <td>unified/remark ecosystem integration</td>
          </tr>
          <tr>
            <td><strong>Pandoc JSON</strong></td>
            <td><code>toPandocJson()</code> / <code>fromPandocJson()</code></td>
            <td>Pandoc pipeline integration, multi-format output</td>
          </tr>
        </tbody>
      </table>

      <h2 id="json">MarkCraft JSON</h2>
      <p>
        MarkCraft's own JSON format is a faithful, typed serialization of the internal
        AST. It supports full round-trip (export → import → same HTML output).
      </p>

      <h3>toJson()</h3>
      <div className="api-method">
        <div className="api-method-header">
          <span className="api-method-name">toJson(doc: DocumentNode, options?: JsonExportOptions): object</span>
          <span className="api-method-badge">Export</span>
        </div>
        <pre><code>{`import { parseToAst, toJson, fromJson } from 'markcraft';

const ast = parseToAst('# Hello\\n\\n**Bold** text.');
const json = toJson(ast);

// With options:
const verbose = toJson(ast, {
  includeRaw: true,    // Add _text field to nodes
  includeStats: true,  // Add _charCount, _wordCount to text nodes
  indent: 2,           // Pretty-print with 2-space indent
});`}</code></pre>
      </div>

      <h3>fromJson()</h3>
      <div className="api-method">
        <div className="api-method-header">
          <span className="api-method-name">fromJson(json: unknown): DocumentNode</span>
          <span className="api-method-badge">Import</span>
        </div>
        <pre><code>{`const restored = fromJson(json);
// restored is a fully usable DocumentNode
const html = renderToHtml(restored); // same output as original`}</code></pre>
      </div>

      <h2 id="mdast">MDAST (unified/remark)</h2>
      <p>
        MDAST is the abstract syntax tree specification used by the{' '}
        <a href="https://unifiedjs.com" rel="noopener noreferrer" target="_blank">unified</a>{' '}
        ecosystem (remark, rehype, etc.). Exporting to MDAST lets you run MarkCraft
        output through remark plugins.
      </p>

      <div className="api-method">
        <div className="api-method-header">
          <span className="api-method-name">toMdast(doc: DocumentNode): MdastRoot</span>
          <span className="api-method-badge">Export</span>
        </div>
        <pre><code>{`import { parseToAst, toMdast, fromMdast } from 'markcraft';

const ast = parseToAst('# Hello World\\n\\nParagraph text.');
const mdast = toMdast(ast);

// mdast is compatible with the unified AST spec:
// {
//   type: 'root',
//   children: [
//     { type: 'heading', depth: 1, children: [...] },
//     { type: 'paragraph', children: [...] },
//   ]
// }`}</code></pre>
      </div>

      <div className="api-method">
        <div className="api-method-header">
          <span className="api-method-name">fromMdast(root: MdastRoot): DocumentNode</span>
          <span className="api-method-badge">Import</span>
        </div>
        <pre><code>{`// Import a MDAST tree (e.g. from remark) into MarkCraft
const markcraftAst = fromMdast(remarkOutput);
const html = renderToHtml(markcraftAst);`}</code></pre>
      </div>

      <h2 id="pandoc">Pandoc JSON</h2>
      <p>
        The Pandoc JSON format is produced by <code>pandoc -t json</code>. Exporting to
        this format lets you pipe MarkCraft output through pandoc for conversion to
        PDF, DOCX, LaTeX, EPUB, and more.
      </p>

      <div className="api-method">
        <div className="api-method-header">
          <span className="api-method-name">toPandocJson(doc: DocumentNode): PandocDocument</span>
          <span className="api-method-badge">Export</span>
        </div>
        <pre><code>{`import { parseToAst, toPandocJson } from 'markcraft';
import { execSync } from 'child_process';
import * as fs from 'fs';

const ast = parseToAst(markdownString);
const pandocJson = toPandocJson(ast);

// Write JSON and convert to PDF using pandoc
fs.writeFileSync('doc.json', JSON.stringify(pandocJson));
execSync('pandoc doc.json -f json -t pdf -o output.pdf');`}</code></pre>
      </div>

      <div className="api-method">
        <div className="api-method-header">
          <span className="api-method-name">fromPandocJson(doc: PandocDocument): DocumentNode</span>
          <span className="api-method-badge">Import</span>
        </div>
        <pre><code>{`// Import a Pandoc JSON document into MarkCraft
const raw = execSync('pandoc doc.docx -t json').toString();
const pandocDoc = JSON.parse(raw);
const ast = fromPandocJson(pandocDoc);
const html = renderToHtml(ast);`}</code></pre>
      </div>

      <h2>Node Type Mappings</h2>
      <table>
        <thead>
          <tr>
            <th>MarkCraft Type</th>
            <th>MDAST Type</th>
            <th>Pandoc Type</th>
          </tr>
        </thead>
        <tbody>
          <tr><td><code>heading</code></td><td><code>heading</code></td><td><code>Header</code></td></tr>
          <tr><td><code>paragraph</code></td><td><code>paragraph</code></td><td><code>Para</code></td></tr>
          <tr><td><code>code_block</code></td><td><code>code</code></td><td><code>CodeBlock</code></td></tr>
          <tr><td><code>blockquote</code></td><td><code>blockquote</code></td><td><code>BlockQuote</code></td></tr>
          <tr><td><code>horizontal_rule</code></td><td><code>thematicBreak</code></td><td><code>HorizontalRule</code></td></tr>
          <tr><td><code>list</code></td><td><code>list</code></td><td><code>BulletList</code> / <code>OrderedList</code></td></tr>
          <tr><td><code>emphasis</code></td><td><code>emphasis</code></td><td><code>Emph</code></td></tr>
          <tr><td><code>strong</code></td><td><code>strong</code></td><td><code>Strong</code></td></tr>
          <tr><td><code>strikethrough</code></td><td><code>delete</code></td><td><code>Strikeout</code></td></tr>
          <tr><td><code>inline_code</code></td><td><code>inlineCode</code></td><td><code>Code</code></td></tr>
          <tr><td><code>link</code></td><td><code>link</code></td><td><code>Link</code></td></tr>
          <tr><td><code>image</code></td><td><code>image</code></td><td><code>Image</code></td></tr>
          <tr><td><code>line_break</code></td><td><code>break</code></td><td><code>LineBreak</code></td></tr>
          <tr><td><code>text</code></td><td><code>text</code></td><td><code>Str</code></td></tr>
        </tbody>
      </table>
    </>
  );
}
