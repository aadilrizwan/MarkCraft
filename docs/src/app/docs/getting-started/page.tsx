export default function GettingStartedPage() {
  return (
    <>
      <h1>Getting Started</h1>
      <p>Get Markcraft up and running in your project in under a minute.</p>

      <h2>Installation</h2>
      <p>Install Markcraft using npm:</p>
      <pre><code>npm install markcraft</code></pre>

      <p>Or with yarn:</p>
      <pre><code>yarn add markcraft</code></pre>

      <h2 id="usage">Basic Usage</h2>
      <p>Import the <code>parse</code> function and pass it a Markdown string:</p>
      <pre><code>{`import { parse } from 'markcraft';

const html = parse('# Hello **World**');
console.log(html);
// Output: <h1>Hello <strong>World</strong></h1>`}</code></pre>

      <h2>Working with the AST</h2>
      <p>For advanced use cases, you can access the Abstract Syntax Tree directly:</p>
      <pre><code>{`import { parseToAst } from 'markcraft';

const ast = parseToAst('# Hello **World**');

// The AST is a tree of typed nodes
console.log(ast.type);           // "document"
console.log(ast.children.length); // 1 (one heading)

const heading = ast.children[0];
console.log(heading.type);       // "heading"
console.log(heading.level);      // 1`}</code></pre>

      <h2>Using the CLI</h2>
      <p>Markcraft includes a command-line tool for converting files:</p>
      <pre><code>{`# Convert a file to HTML
markcraft README.md

# Save to a file
markcraft input.md -o output.html

# Wrap in a full HTML document
markcraft --wrap input.md -o page.html

# Read from stdin
echo "# Hello" | markcraft`}</code></pre>

      <h2>Configuration</h2>
      <p>Markcraft is configurable via the options object:</p>
      <pre><code>{`import { parse } from 'markcraft';

const html = parse(markdown, {
  gfm: true,           // GitHub-Flavored Markdown
  strikethrough: true,  // ~~deleted~~ syntax
  tables: true,         // GFM tables
  sanitize: true,       // XSS protection
  breaks: 'commonmark', // Line break handling
});`}</code></pre>

      <div className="callout info">
        <p className="callout-title">📖 Next Steps</p>
        <p>Check out the <a href="/docs/api-reference">API Reference</a> for the complete list of
        functions and options, or try the <a href="/playground">Playground</a> to experiment live.</p>
      </div>

      <h2>TypeScript Support</h2>
      <p>Markcraft is written in TypeScript and ships with full type definitions.
      All AST node types are exported:</p>
      <pre><code>{`import {
  DocumentNode,
  HeadingNode,
  ParagraphNode,
  BlockNode,
  InlineNode,
  NodeType,
} from 'markcraft';

// Full type safety when working with the AST
function processHeadings(node: HeadingNode) {
  console.log(\`H\${node.level}: \${node.children.length} children\`);
}`}</code></pre>
    </>
  );
}
