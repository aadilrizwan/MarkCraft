export default function DocsPage() {
  return (
    <>
      <h1>Documentation</h1>
      <p>Welcome to the Markcraft documentation. Markcraft is a lightweight, zero-dependency
      Markdown-to-HTML parser written in TypeScript.</p>

      <div className="callout info">
        <p className="callout-title">💡 New to Markcraft?</p>
        <p>Start with the <a href="/docs/getting-started">Getting Started</a> guide to install
        and use Markcraft in your project.</p>
      </div>

      <h2>Architecture</h2>
      <p>Markcraft uses a three-stage pipeline to convert Markdown to HTML:</p>

      <pre><code>{`Input String → Tokenizer → Parser (AST) → Renderer → HTML String`}</code></pre>

      <ol>
        <li><strong>Tokenizer</strong> — Splits raw Markdown into block-level tokens (headings, paragraphs, code blocks, lists, etc.)</li>
        <li><strong>Parser</strong> — Converts block tokens into an AST (Abstract Syntax Tree), processing inline formatting along the way</li>
        <li><strong>Renderer</strong> — Walks the AST and produces HTML output</li>
      </ol>

      <h2>Features Overview</h2>

      <table>
        <thead>
          <tr>
            <th>Feature</th>
            <th>Module</th>
            <th>Description</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Block Parsing</td>
            <td><code>tokenizer.ts</code></td>
            <td>Headings, paragraphs, code blocks, blockquotes, lists, tables, horizontal rules</td>
          </tr>
          <tr>
            <td>Inline Parsing</td>
            <td><code>inline-parser.ts</code></td>
            <td>Bold, italic, strikethrough, code spans, links, images, escape sequences</td>
          </tr>
          <tr>
            <td>HTML Rendering</td>
            <td><code>renderer.ts</code></td>
            <td>Converts AST to clean, semantic HTML</td>
          </tr>
          <tr>
            <td>Text Rendering</td>
            <td><code>text-renderer.ts</code></td>
            <td>Plain text output with box-drawing tables</td>
          </tr>
          <tr>
            <td>Formatting</td>
            <td><code>formatter.ts</code></td>
            <td>AST back to normalized Markdown (round-trip)</td>
          </tr>
          <tr>
            <td>Plugin System</td>
            <td><code>plugins.ts</code></td>
            <td>Extensible hooks for pre/post processing and AST transforms</td>
          </tr>
          <tr>
            <td>Linter</td>
            <td><code>lint.ts</code></td>
            <td>16 configurable Markdown validation rules</td>
          </tr>
          <tr>
            <td>Frontmatter</td>
            <td><code>frontmatter.ts</code></td>
            <td>YAML-style metadata extraction</td>
          </tr>
          <tr>
            <td>Emoji</td>
            <td><code>emoji.ts</code></td>
            <td>200+ shortcode conversions</td>
          </tr>
          <tr>
            <td>Sanitizer</td>
            <td><code>sanitizer.ts</code></td>
            <td>XSS prevention for rendered HTML</td>
          </tr>
          <tr>
            <td>Visitors</td>
            <td><code>visitors.ts</code></td>
            <td>AST traversal, transformation, and statistics</td>
          </tr>
          <tr>
            <td>CLI</td>
            <td><code>cli.ts</code></td>
            <td>Command-line Markdown conversion tool</td>
          </tr>
        </tbody>
      </table>

      <h2>Supported Markdown Syntax</h2>

      <h3>Block Elements</h3>
      <ul>
        <li>ATX headings (<code># H1</code> through <code>###### H6</code>)</li>
        <li>Paragraphs (blank line separated)</li>
        <li>Fenced code blocks with language identifier</li>
        <li>Blockquotes with lazy continuation</li>
        <li>Ordered and unordered lists</li>
        <li>GFM tables with alignment</li>
        <li>Horizontal rules (<code>---</code>, <code>***</code>, <code>___</code>)</li>
      </ul>

      <h3>Inline Elements</h3>
      <ul>
        <li><code>**bold**</code> and <code>*italic*</code></li>
        <li><code>~~strikethrough~~</code></li>
        <li>Inline <code>`code`</code> spans</li>
        <li><code>[links](url &quot;title&quot;)</code></li>
        <li><code>![images](url &quot;title&quot;)</code></li>
        <li>Backslash escape sequences</li>
        <li>Hard line breaks (two trailing spaces)</li>
      </ul>
    </>
  );
}
