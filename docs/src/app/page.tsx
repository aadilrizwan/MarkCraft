export default function HomePage() {
  return (
    <main>
      {/* Hero */}
      <section className="hero">
        <div className="hero-badge">
          <span className="hero-badge-dot" />
          v1.0.0 — Now Available
        </div>
        <h1 className="hero-title">
          <span className="hero-title-gradient">Parse Markdown.</span>
          <br />
          Your way.
        </h1>
        <p className="hero-subtitle">
          A lightweight, zero-dependency TypeScript library that converts Markdown
          to HTML with full plugin support, linting, and multiple output formats.
        </p>
        <div className="hero-actions">
          <a href="/docs/getting-started" className="btn btn-primary">
            Get Started →
          </a>
          <a href="/playground" className="btn btn-secondary">
            ▶ Playground
          </a>
        </div>
        <div className="install-banner">
          <div className="install-cmd">
            <span className="dollar">$</span>
            <span className="cmd-text">npm install markcraft</span>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="features-section">
        <div className="section-header">
          <p className="section-label">Features</p>
          <h2 className="section-title">Everything you need</h2>
          <p className="section-subtitle">
            From basic parsing to advanced AST manipulation — Markcraft has you covered.
          </p>
        </div>

        <div className="features-grid">
          <div className="feature-card">
            <div className="feature-icon">⚡</div>
            <h3>Zero Dependencies</h3>
            <p>
              No runtime dependencies. Only TypeScript and Jest for development.
              Ship less code, load faster.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">🔌</div>
            <h3>Plugin System</h3>
            <p>
              Extend the parser with custom hooks for preprocessing, AST transforms,
              and post-processing. Includes 5 built-in plugins.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">🔍</div>
            <h3>Markdown Linter</h3>
            <p>
              16 configurable lint rules to validate your Markdown documents.
              Check heading structure, image alt text, link integrity, and more.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">🌲</div>
            <h3>AST Access</h3>
            <p>
              Full access to the Abstract Syntax Tree. Walk, transform, clone,
              and collect nodes with the visitor pattern utilities.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">📝</div>
            <h3>Multiple Outputs</h3>
            <p>
              Render to HTML, plain text, or back to normalized Markdown.
              Tables render with box-drawing characters in text mode.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">🛡️</div>
            <h3>Built-in Sanitizer</h3>
            <p>
              XSS protection out of the box. Strips dangerous tags, event handlers,
              and javascript: URLs automatically.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">😀</div>
            <h3>Emoji Support</h3>
            <p>
              200+ emoji shortcodes like :rocket: and :heart:. GitHub-compatible
              shortcode syntax with search and listing APIs.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">📋</div>
            <h3>Frontmatter</h3>
            <p>
              Parse YAML-style frontmatter metadata from documents.
              Extract title, date, tags, and custom fields.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">⌨️</div>
            <h3>CLI Included</h3>
            <p>
              Convert Markdown files from the command line. Supports file input,
              stdin piping, output files, and full HTML document wrapping.
            </p>
          </div>
        </div>
      </section>

      {/* Code Example */}
      <section className="code-section">
        <div className="section-header">
          <p className="section-label">Quick Start</p>
          <h2 className="section-title">Simple by design</h2>
          <p className="section-subtitle">
            Parse Markdown in one line. Access the AST for advanced use cases.
          </p>
        </div>

        <div className="code-window">
          <div className="code-window-header">
            <span className="code-dot red" />
            <span className="code-dot yellow" />
            <span className="code-dot green" />
            <span className="code-window-title">example.ts</span>
          </div>
          <div className="code-window-body">
            <pre>{`import { parse, parseToAst, lint } from 'markcraft';

// Simple: Markdown → HTML
const html = parse('# Hello **World**');
// Output: <h1>Hello <strong>World</strong></h1>

// Advanced: Get the AST
const ast = parseToAst('# Hello **World**');
console.log(ast.children[0].type); // "heading"

// Lint: Validate your Markdown
const result = lint(ast, { singleH1: true });
console.log(result.passed); // true`}</pre>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="footer-content">
          <p className="footer-logo">Markcraft</p>
          <p className="footer-text">
            A lightweight Markdown parser for TypeScript. MIT License.
          </p>
          <ul className="footer-links">
            <li><a href="/docs">Documentation</a></li>
            <li><a href="/playground">Playground</a></li>
            <li><a href="https://github.com" target="_blank" rel="noopener noreferrer">GitHub</a></li>
            <li><a href="https://www.npmjs.com" target="_blank" rel="noopener noreferrer">npm</a></li>
          </ul>
        </div>
      </footer>
    </main>
  );
}
