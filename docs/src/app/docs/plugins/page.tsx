export default function PluginsPage() {
  return (
    <>
      <h1>Plugin System</h1>
      <p>Markcraft&apos;s plugin system lets you extend the parser with custom functionality
      through lifecycle hooks.</p>

      <h2>Plugin Lifecycle</h2>
      <p>Plugins can hook into four phases of the parsing pipeline:</p>
      <pre><code>{`Markdown → [preprocess] → Tokenize → [afterTokenize] → AST → [transformAst] → HTML → [postprocess]`}</code></pre>

      <table>
        <thead>
          <tr>
            <th>Hook</th>
            <th>Input</th>
            <th>Output</th>
            <th>Use Case</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><code>preprocess</code></td>
            <td>Raw Markdown string</td>
            <td>Modified Markdown string</td>
            <td>Custom syntax, text replacement</td>
          </tr>
          <tr>
            <td><code>afterTokenize</code></td>
            <td>Block token array</td>
            <td>Modified token array</td>
            <td>Token filtering, custom blocks</td>
          </tr>
          <tr>
            <td><code>transformAst</code></td>
            <td>DocumentNode AST</td>
            <td>Modified AST</td>
            <td>Node manipulation, injection</td>
          </tr>
          <tr>
            <td><code>postprocess</code></td>
            <td>HTML string</td>
            <td>Modified HTML string</td>
            <td>Class injection, link rewriting</td>
          </tr>
        </tbody>
      </table>

      <h2>Creating a Plugin</h2>
      <pre><code>{`import { Plugin, PluginManager } from 'markcraft';

const myPlugin: Plugin = {
  name: 'my-custom-plugin',
  description: 'Does something cool',
  priority: 50,  // Lower = runs first (default: 100)
  hooks: {
    preprocess: (markdown) => {
      // Replace custom syntax before parsing
      return markdown.replace(/::note::/g, '> **Note:**');
    },
    postprocess: (html) => {
      // Add CSS classes after rendering
      return html.replace(/<h1>/g, '<h1 class="title">');
    },
  },
};

const manager = new PluginManager();
manager.register(myPlugin);`}</code></pre>

      <h2>Built-in Plugins</h2>

      <h3>External Links</h3>
      <p>Adds <code>target=&quot;_blank&quot;</code> and <code>rel=&quot;noopener noreferrer&quot;</code> to external links:</p>
      <pre><code>{`import { createExternalLinksPlugin } from 'markcraft';

const plugin = createExternalLinksPlugin();
manager.register(plugin);
// All https:// links now open in new tabs`}</code></pre>

      <h3>Class Prefix</h3>
      <p>Adds CSS class prefixes to all block elements:</p>
      <pre><code>{`import { createClassPrefixPlugin } from 'markcraft';

const plugin = createClassPrefixPlugin('mc');
// <h1> becomes <h1 class="mc-heading mc-h1">
// <p> becomes <p class="mc-paragraph">`}</code></pre>

      <h3>Heading Anchors</h3>
      <p>Generates ID attributes and anchor links for headings:</p>
      <pre><code>{`import { createHeadingAnchorsPlugin } from 'markcraft';

const plugin = createHeadingAnchorsPlugin();
// <h2>My Section</h2> becomes:
// <h2 id="my-section"><a href="#my-section">#</a> My Section</h2>`}</code></pre>

      <h3>Responsive Tables</h3>
      <p>Wraps tables in responsive overflow containers:</p>
      <pre><code>{`import { createResponsiveTablesPlugin } from 'markcraft';

const plugin = createResponsiveTablesPlugin();
// <table> becomes <div class="table-responsive"><table>...</table></div>`}</code></pre>

      <h3>No Images</h3>
      <p>Strips all images from the output:</p>
      <pre><code>{`import { createNoImagesPlugin } from 'markcraft';

const plugin = createNoImagesPlugin();
// All <img> tags are removed from output`}</code></pre>

      <h2>Plugin Manager API</h2>
      <pre><code>{`const manager = new PluginManager();

// Register and unregister
manager.register(plugin);
manager.unregister('plugin-name');

// Query
manager.hasPlugin('name');      // boolean
manager.getPlugin('name');      // Plugin | undefined
manager.getPlugins();           // ReadonlyArray<Plugin>
manager.count;                  // number

// Run hooks manually
const md = manager.runPreprocess(markdown);
const tokens = manager.runAfterTokenize(tokens);
const ast = manager.runTransformAst(ast);
const html = manager.runPostprocess(html);

// Reset
manager.clear();`}</code></pre>

      <div className="callout warning">
        <p className="callout-title">⚠️ Plugin Ordering</p>
        <p>Plugins run in priority order (lower number = runs first).
        Default priority is 100. Set <code>priority</code> when order matters.</p>
      </div>
    </>
  );
}
