export default function StreamingPage() {
  return (
    <>
      <h1>Streaming Parser</h1>
      <p>
        MarkCraft's streaming parser accepts Markdown text in arbitrary-sized chunks and
        emits parsed block nodes as they complete. This is ideal for:
      </p>
      <ul>
        <li>Processing large files without loading everything into memory</li>
        <li>Network streams where data arrives incrementally</li>
        <li>Live-preview editors that need to update as the user types</li>
        <li>Server-sent-events and streaming LLM responses</li>
      </ul>

      <div className="callout info">
        <p className="callout-title">💡 Chunk safety</p>
        <p>
          The parser correctly handles all constructs that span chunk boundaries —
          fenced code blocks, blockquotes, tables. It buffers partial content until
          a block is complete before emitting it.
        </p>
      </div>

      <h2>Quick Start</h2>
      <pre><code>{`import { StreamingParser } from 'markcraft';

const parser = new StreamingParser({ renderHtml: true });

parser.on('html', ({ data }) => process.stdout.write(data));
parser.on('done', () => console.log('\\nDone!'));

// Feed chunks of any size
parser.write('# Hello World\\n\\n');
parser.write('This is a paragraph.\\n\\n');
parser.write('- Item 1\\n- Item 2\\n\\n');

// Signal end of input
parser.flush();`}</code></pre>

      <h2 id="constructor">new StreamingParser(options?)</h2>
      <div className="api-method">
        <div className="api-method-header">
          <span className="api-method-name">new StreamingParser(options?: StreamingOptions)</span>
          <span className="api-method-badge">Class</span>
        </div>
        <p>Create a new streaming parser instance.</p>

        <h3>StreamingOptions</h3>
        <table>
          <thead>
            <tr><th>Option</th><th>Type</th><th>Default</th><th>Description</th></tr>
          </thead>
          <tbody>
            <tr><td><code>eagerEmit</code></td><td><code>boolean</code></td><td><code>true</code></td><td>Emit blocks as blank lines are encountered</td></tr>
            <tr><td><code>maxBuffer</code></td><td><code>number</code></td><td><code>65536</code></td><td>Max buffer size in bytes before forced flush</td></tr>
            <tr><td><code>documentMode</code></td><td><code>boolean</code></td><td><code>false</code></td><td>Emit single DocumentNode instead of individual blocks</td></tr>
            <tr><td><code>renderHtml</code></td><td><code>boolean</code></td><td><code>false</code></td><td>Automatically render each block to HTML</td></tr>
            <tr><td><code>stripFrontmatter</code></td><td><code>boolean</code></td><td><code>false</code></td><td>Strip YAML frontmatter from the beginning</td></tr>
          </tbody>
        </table>
      </div>

      <h2 id="events">Events</h2>
      <table>
        <thead>
          <tr><th>Event</th><th>Data Type</th><th>Description</th></tr>
        </thead>
        <tbody>
          <tr><td><code>block</code></td><td><code>BlockNode</code></td><td>Emitted for each completed block (when <code>renderHtml: false</code>)</td></tr>
          <tr><td><code>html</code></td><td><code>string</code></td><td>Emitted for each completed block as HTML (when <code>renderHtml: true</code>)</td></tr>
          <tr><td><code>document</code></td><td><code>DocumentNode</code></td><td>Emitted once at flush when <code>documentMode: true</code></td></tr>
          <tr><td><code>frontmatter</code></td><td><code>Record&lt;string, unknown&gt;</code></td><td>Emitted if frontmatter is found at the start</td></tr>
          <tr><td><code>done</code></td><td><code>{'{ totalEvents, totalBytes }'}</code></td><td>Emitted after flush completes</td></tr>
          <tr><td><code>error</code></td><td><code>Error</code></td><td>Emitted on parse errors or invalid writes</td></tr>
        </tbody>
      </table>

      <h2>Methods</h2>
      <div className="api-method">
        <div className="api-method-header">
          <span className="api-method-name">parser.write(chunk: string): this</span>
        </div>
        <p>Feed a chunk of text into the parser. The chunk can be any size.</p>
      </div>

      <div className="api-method">
        <div className="api-method-header">
          <span className="api-method-name">parser.flush(): this</span>
        </div>
        <p>Signal end of input. Flushes any remaining buffered content and emits <code>done</code>.</p>
      </div>

      <div className="api-method">
        <div className="api-method-header">
          <span className="api-method-name">parser.reset(): this</span>
        </div>
        <p>Reset the parser state so it can be reused for a new document.</p>
      </div>

      <h2>Node.js Pipe Integration</h2>
      <p>Use <code>createStreamingPipeline()</code> to create a Transform-stream-compatible adapter:</p>
      <pre><code>{`import { createStreamingPipeline } from 'markcraft';
import * as fs from 'fs';

const pipeline = createStreamingPipeline({ renderHtml: true });

fs.createReadStream('document.md')
  .pipe(pipeline)
  .pipe(fs.createWriteStream('output.html'));`}</code></pre>

      <h2>Async / Await Usage</h2>
      <pre><code>{`import { parseStreaming } from 'markcraft';

const chunks = [
  '# Hello\\n\\n',
  'First paragraph.\\n\\n',
  'Second paragraph.\\n\\n',
];

const { blocks, html } = await parseStreaming(chunks, { renderHtml: true });
console.log(blocks.length); // 3
console.log(html);          // rendered HTML`}</code></pre>

      <h2>Frontmatter Stripping</h2>
      <pre><code>{`const parser = new StreamingParser({ stripFrontmatter: true });

parser.on('frontmatter', ({ data }) => {
  console.log('Title:', data.title);
  console.log('Date:', data.date);
});

parser.on('block', ({ data }) => {
  // Block events only fire for non-frontmatter content
});

parser.write('---\\ntitle: My Post\\ndate: 2024-01-01\\n---\\n\\n# Content\\n\\n');
parser.flush();`}</code></pre>

      <h2>Performance Characteristics</h2>
      <ul>
        <li><strong>Memory</strong>: O(1) per block — only one block is held in memory at a time</li>
        <li><strong>Latency</strong>: Sub-millisecond per chunk for typical document sizes</li>
        <li><strong>Buffer</strong>: Default 64KB buffer limit prevents unbounded memory growth</li>
      </ul>
    </>
  );
}
