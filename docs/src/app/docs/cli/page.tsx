export default function CliPage() {
  return (
    <>
      <h1>CLI Reference</h1>
      <p>Markcraft includes a command-line tool for converting Markdown files to HTML.</p>

      <h2>Usage</h2>
      <pre><code>{`markcraft [OPTIONS] [FILE]`}</code></pre>

      <h2>Arguments</h2>
      <table>
        <thead>
          <tr>
            <th>Argument</th>
            <th>Description</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><code>FILE</code></td>
            <td>Input Markdown file. If omitted, reads from stdin.</td>
          </tr>
        </tbody>
      </table>

      <h2>Options</h2>
      <table>
        <thead>
          <tr>
            <th>Flag</th>
            <th>Description</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><code>-o, --output &lt;FILE&gt;</code></td>
            <td>Write HTML output to a file instead of stdout</td>
          </tr>
          <tr>
            <td><code>--wrap</code></td>
            <td>Wrap output in a full HTML document with default styles</td>
          </tr>
          <tr>
            <td><code>-h, --help</code></td>
            <td>Show help message</td>
          </tr>
          <tr>
            <td><code>-v, --version</code></td>
            <td>Show version number</td>
          </tr>
        </tbody>
      </table>

      <h2>Examples</h2>

      <h3>Convert a file</h3>
      <pre><code>{`markcraft README.md`}</code></pre>
      <p>Outputs HTML to stdout.</p>

      <h3>Save to file</h3>
      <pre><code>{`markcraft README.md -o output.html`}</code></pre>

      <h3>Full HTML page</h3>
      <pre><code>{`markcraft --wrap README.md -o page.html`}</code></pre>
      <p>Wraps the output in a complete HTML document with embedded styles for
      code blocks, tables, blockquotes, and more.</p>

      <h3>Pipe from stdin</h3>
      <pre><code>{`echo "# Hello **World**" | markcraft`}</code></pre>

      <h3>Process multiple files</h3>
      <pre><code>{`for file in docs/*.md; do
  markcraft "$file" -o "build/$(basename "$file" .md).html"
done`}</code></pre>

      <div className="callout info">
        <p className="callout-title">💡 Tip</p>
        <p>Use the <code>--wrap</code> flag when you want a standalone HTML page that can be
        opened directly in a browser. Without it, you get a fragment suitable for embedding
        in your own HTML templates.</p>
      </div>
    </>
  );
}
