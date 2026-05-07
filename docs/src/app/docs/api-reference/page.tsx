export default function ApiReferencePage() {
  return (
    <>
      <h1>API Reference</h1>
      <p>Complete reference for all public functions exported by Markcraft.</p>

      <h2 id="parse">parse()</h2>
      <div className="api-method">
        <div className="api-method-header">
          <span className="api-method-name">parse(markdown: string): string</span>
          <span className="api-method-badge">Core</span>
        </div>
        <p>Parses a Markdown string and returns an HTML string. This is the main entry point for most use cases.</p>
        <pre><code>{`import { parse } from 'markcraft';

const html = parse('# Hello **World**');
// Returns: '<h1>Hello <strong>World</strong></h1>'`}</code></pre>
        <dl className="api-params">
          <dt>markdown</dt>
          <dd><code>string</code> — The raw Markdown input text</dd>
          <dt>Returns</dt>
          <dd><code>string</code> — The rendered HTML output</dd>
        </dl>
      </div>

      <h2 id="parseToAst">parseToAst()</h2>
      <div className="api-method">
        <div className="api-method-header">
          <span className="api-method-name">parseToAst(markdown: string): DocumentNode</span>
          <span className="api-method-badge">Core</span>
        </div>
        <p>Parses Markdown into an AST (Abstract Syntax Tree). Use this when you need to inspect,
        transform, or process the parsed structure before rendering.</p>
        <pre><code>{`import { parseToAst } from 'markcraft';

const ast = parseToAst('# Title\\n\\nParagraph text.');
console.log(ast.children.length); // 2
console.log(ast.children[0].type); // "heading"
console.log(ast.children[1].type); // "paragraph"`}</code></pre>
        <dl className="api-params">
          <dt>markdown</dt>
          <dd><code>string</code> — The raw Markdown input text</dd>
          <dt>Returns</dt>
          <dd><code>DocumentNode</code> — The root AST node containing all parsed blocks</dd>
        </dl>
      </div>

      <h2 id="tokenize">tokenize()</h2>
      <div className="api-method">
        <div className="api-method-header">
          <span className="api-method-name">tokenize(input: string): BlockToken[]</span>
          <span className="api-method-badge">Low-level</span>
        </div>
        <p>Low-level function that splits Markdown into block-level tokens. Most users should
        use <code>parse()</code> or <code>parseToAst()</code> instead.</p>
        <pre><code>{`import { tokenize } from 'markcraft';

const tokens = tokenize('# Heading\\n\\nParagraph');
console.log(tokens.length); // 2
console.log(tokens[0].type); // "heading"`}</code></pre>
      </div>

      <h2 id="parseInline">parseInline()</h2>
      <div className="api-method">
        <div className="api-method-header">
          <span className="api-method-name">parseInline(text: string): InlineNode[]</span>
          <span className="api-method-badge">Low-level</span>
        </div>
        <p>Parses inline Markdown content (emphasis, links, code, etc.) into an array of inline AST nodes.</p>
        <pre><code>{`import { parseInline } from 'markcraft';

const nodes = parseInline('Hello **world** and *italic*');
// Returns array of Text, Strong, Text, Emphasis, Text nodes`}</code></pre>
      </div>

      <h2 id="renderToHtml">renderToHtml()</h2>
      <div className="api-method">
        <div className="api-method-header">
          <span className="api-method-name">renderToHtml(document: DocumentNode): string</span>
          <span className="api-method-badge">Renderer</span>
        </div>
        <p>Renders a Document AST node into an HTML string. Use this after <code>parseToAst()</code>
        and any custom AST transformations.</p>
        <pre><code>{`import { parseToAst, renderToHtml } from 'markcraft';

const ast = parseToAst('# Hello');
const html = renderToHtml(ast);
// Returns: '<h1>Hello</h1>'`}</code></pre>
      </div>

      <h2>AST Node Types</h2>
      <p>All AST nodes have a <code>type</code> property from the <code>NodeType</code> enum:</p>
      <table>
        <thead>
          <tr>
            <th>Block Nodes</th>
            <th>Inline Nodes</th>
          </tr>
        </thead>
        <tbody>
          <tr><td><code>Document</code></td><td><code>Text</code></td></tr>
          <tr><td><code>Heading</code></td><td><code>Emphasis</code></td></tr>
          <tr><td><code>Paragraph</code></td><td><code>Strong</code></td></tr>
          <tr><td><code>Blockquote</code></td><td><code>Strikethrough</code></td></tr>
          <tr><td><code>CodeBlock</code></td><td><code>InlineCode</code></td></tr>
          <tr><td><code>List</code></td><td><code>Link</code></td></tr>
          <tr><td><code>ListItem</code></td><td><code>Image</code></td></tr>
          <tr><td><code>Table</code></td><td><code>LineBreak</code></td></tr>
          <tr><td><code>HorizontalRule</code></td><td></td></tr>
        </tbody>
      </table>
    </>
  );
}
