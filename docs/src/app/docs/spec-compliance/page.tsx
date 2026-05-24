export default function SpecCompliancePage() {
  return (
    <>
      <h1>CommonMark Spec Compliance</h1>
      <p>
        MarkCraft includes a built-in compliance reporter that runs examples from the{' '}
        <a href="https://spec.commonmark.org/" rel="noopener noreferrer" target="_blank">
          CommonMark specification
        </a>{' '}
        against MarkCraft's parser and produces graded reports.
      </p>

      <div className="callout info">
        <p className="callout-title">📊 What is CommonMark?</p>
        <p>
          CommonMark is a strongly defined, highly compatible specification of Markdown.
          It resolves ambiguities in the original Markdown specification with precise,
          machine-testable rules.
        </p>
      </div>

      <h2>Quick Start</h2>
      <pre><code>{`import { runSpecSuite, formatComplianceReport } from 'markcraft';

const report = runSpecSuite();
console.log(formatComplianceReport(report));

// Output:
// ╔══════════════════════════════════════════════════════╗
// ║      MarkCraft CommonMark Compliance Report          ║
// ╚══════════════════════════════════════════════════════╝
//
// Grade: B  (82.4% pass rate)
// Total: 51 | Passed: 42 | Failed: 5 | Skipped: 4
//
// By Section:
// ────────────────────────────────────────────────────────
//   ATX headings              [████████████████████]  100%
//   Fenced code blocks        [███████████████░░░░░]   75%
//   Lists                     [████████████████░░░░]   80%
//   ...`}</code></pre>

      <h2 id="runSpecSuite">runSpecSuite()</h2>
      <div className="api-method">
        <div className="api-method-header">
          <span className="api-method-name">runSpecSuite(options?: SpecRunOptions): ComplianceReport</span>
          <span className="api-method-badge">Core</span>
        </div>
        <p>Run the full spec suite and return a detailed compliance report.</p>
        <dl className="api-params">
          <dt>options.sections</dt>
          <dd><code>string[]</code> — Limit to specific spec sections (default: all)</dd>
          <dt>options.maxFailures</dt>
          <dd><code>number</code> — Stop after this many failures (default: Infinity)</dd>
          <dt>options.normalizeWhitespace</dt>
          <dd><code>boolean</code> — Normalize whitespace before comparison (default: true)</dd>
          <dt>options.includeSkipped</dt>
          <dd><code>boolean</code> — Include known-unsupported examples (default: false)</dd>
          <dt>options.normalizer</dt>
          <dd><code>(html: string) =&gt; string</code> — Custom HTML normalizer function</dd>
        </dl>
      </div>

      <h2 id="runSpecSection">runSpecSection()</h2>
      <div className="api-method">
        <div className="api-method-header">
          <span className="api-method-name">runSpecSection(section: string, options?: SpecRunOptions): SpecSectionResult</span>
          <span className="api-method-badge">Core</span>
        </div>
        <p>Run only examples from a single spec section.</p>
        <pre><code>{`const result = runSpecSection('ATX headings');
console.log(\`Pass rate: \${(result.passRate * 100).toFixed(1)}%\`);
console.log(\`\${result.passed}/\${result.total} examples pass\`);

// Inspect individual failures
for (const r of result.results.filter(r => !r.passed && !r.skipped)) {
  console.log(\`Example #\${r.example}:\`);
  console.log(\`  Input:    \${JSON.stringify(r.markdown)}\`);
  console.log(\`  Expected: \${JSON.stringify(r.expected)}\`);
  console.log(\`  Got:      \${JSON.stringify(r.actual)}\`);
}`}</code></pre>
      </div>

      <h2 id="formatComplianceReport">formatComplianceReport()</h2>
      <div className="api-method">
        <div className="api-method-header">
          <span className="api-method-name">
            formatComplianceReport(report: ComplianceReport, format?: 'text' | 'markdown' | 'json'): string
          </span>
          <span className="api-method-badge">Formatter</span>
        </div>
        <pre><code>{`// Text format (default) — for terminal output
const text = formatComplianceReport(report, 'text');

// Markdown format — for GitHub PRs, docs
const md = formatComplianceReport(report, 'markdown');

// JSON format — for CI pipelines
const json = formatComplianceReport(report, 'json');`}</code></pre>
      </div>

      <h2>Spec Sections Covered</h2>
      <table>
        <thead>
          <tr><th>Section</th><th>Status</th></tr>
        </thead>
        <tbody>
          <tr><td>ATX headings</td><td>✅ Tested</td></tr>
          <tr><td>Setext headings</td><td>✅ Tested</td></tr>
          <tr><td>Thematic breaks</td><td>✅ Tested</td></tr>
          <tr><td>Fenced code blocks</td><td>✅ Tested</td></tr>
          <tr><td>Indented code blocks</td><td>⚠️ Partial (known skip)</td></tr>
          <tr><td>Block quotes</td><td>⚠️ Partial (known skip)</td></tr>
          <tr><td>Lists</td><td>✅ Tested</td></tr>
          <tr><td>Links</td><td>✅ Tested</td></tr>
          <tr><td>Images</td><td>✅ Tested</td></tr>
          <tr><td>Emphasis</td><td>✅ Tested</td></tr>
          <tr><td>Strikethrough</td><td>✅ Tested</td></tr>
          <tr><td>Backslash escapes</td><td>⚠️ Partial</td></tr>
          <tr><td>Inlines</td><td>✅ Tested</td></tr>
          <tr><td>Hard line breaks</td><td>✅ Tested</td></tr>
          <tr><td>Tables (GFM extension)</td><td>✅ Tested</td></tr>
          <tr><td>Paragraphs</td><td>✅ Tested</td></tr>
        </tbody>
      </table>

      <h2>Grading Scale</h2>
      <table>
        <thead>
          <tr><th>Grade</th><th>Pass Rate</th></tr>
        </thead>
        <tbody>
          <tr><td>A</td><td>≥ 95%</td></tr>
          <tr><td>B</td><td>≥ 85%</td></tr>
          <tr><td>C</td><td>≥ 70%</td></tr>
          <tr><td>D</td><td>≥ 50%</td></tr>
          <tr><td>F</td><td>&lt; 50%</td></tr>
        </tbody>
      </table>

      <h2>ComplianceReport Structure</h2>
      <pre><code>{`interface ComplianceReport {
  timestamp: string;        // ISO 8601 timestamp
  totalExamples: number;    // Total spec examples run
  totalPassed: number;      // Number passing
  totalFailed: number;      // Number failing
  totalSkipped: number;     // Number skipped (known unsupported)
  overallPassRate: number;  // 0-1 pass rate
  sections: SpecSectionResult[]; // Per-section breakdown
  failures: SpecResult[];   // All failing examples
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
}`}</code></pre>
    </>
  );
}
