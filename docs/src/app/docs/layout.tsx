export default function DocsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="docs-layout">
      <aside className="sidebar">
        <div className="sidebar-group">
          <p className="sidebar-group-title">Getting Started</p>
          <a href="/docs" className="sidebar-link">Overview</a>
          <a href="/docs/getting-started" className="sidebar-link">Installation</a>
          <a href="/docs/getting-started#usage" className="sidebar-link">Basic Usage</a>
        </div>

        <div className="sidebar-group">
          <p className="sidebar-group-title">Core API</p>
          <a href="/docs/api-reference" className="sidebar-link">API Reference</a>
          <a href="/docs/api-reference#parse" className="sidebar-link">parse()</a>
          <a href="/docs/api-reference#parseToAst" className="sidebar-link">parseToAst()</a>
          <a href="/docs/api-reference#tokenize" className="sidebar-link">tokenize()</a>
          <a href="/docs/api-reference#renderToHtml" className="sidebar-link">renderToHtml()</a>
        </div>

        <div className="sidebar-group">
          <p className="sidebar-group-title">Processing</p>
          <a href="/docs/plugins" className="sidebar-link">Plugins</a>
          <a href="/docs/linter" className="sidebar-link">Linter</a>
          <a href="/docs/frontmatter" className="sidebar-link">Frontmatter</a>
          <a href="/docs/emoji" className="sidebar-link">Emoji</a>
          <a href="/docs/sanitizer" className="sidebar-link">Sanitizer</a>
          <a href="/docs/highlight" className="sidebar-link">Syntax Highlighting</a>
        </div>

        <div className="sidebar-group">
          <p className="sidebar-group-title">Advanced</p>
          <a href="/docs/ast" className="sidebar-link">AST Structure</a>
          <a href="/docs/visitors" className="sidebar-link">Visitors &amp; Transforms</a>
          <a href="/docs/text-renderer" className="sidebar-link">Text Renderer</a>
          <a href="/docs/formatter" className="sidebar-link">Formatter</a>
          <a href="/docs/streaming" className="sidebar-link">Streaming Parser</a>
          <a href="/docs/diff" className="sidebar-link">Diff &amp; Patch</a>
          <a href="/docs/export" className="sidebar-link">Export Formats</a>
        </div>

        <div className="sidebar-group">
          <p className="sidebar-group-title">Quality</p>
          <a href="/docs/spec-compliance" className="sidebar-link">Spec Compliance</a>
          <a href="/docs/benchmark" className="sidebar-link">Benchmarking</a>
        </div>

        <div className="sidebar-group">
          <p className="sidebar-group-title">Tools</p>
          <a href="/docs/cli" className="sidebar-link">CLI</a>
          <a href="/playground" className="sidebar-link">Playground</a>
        </div>
      </aside>

      <div className="docs-content">
        {children}
      </div>
    </div>
  );
}
