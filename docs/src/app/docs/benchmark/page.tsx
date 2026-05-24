export default function BenchmarkPage() {
  return (
    <>
      <h1>Benchmarking</h1>
      <p>
        MarkCraft includes a built-in benchmarking harness for measuring parse throughput,
        render speed, and pipeline performance. Results include statistical metrics
        (median, mean, p95, p99, standard deviation) and support regression detection
        between runs.
      </p>

      <h2>Quick Start</h2>
      <pre><code>{`import { runBenchmark, formatBenchmarkReport } from 'markcraft';

const result = runBenchmark();
console.log(formatBenchmarkReport(result));

// Output:
// ╔══════════════════════════════════════════════════════╗
// ║          MarkCraft Benchmark Results                 ║
// ╚══════════════════════════════════════════════════════╝
//
// Node.js   : v22.1.0
// Platform  : linux/x64
//
// ┌────────────────────────┬──────────┬───────────┬────────────┬──────────┐
// │ Suite/Size/Profile     │ Median   │ P95       │ Throughput │ Ops/s    │
// ├────────────────────────┼──────────┼───────────┼────────────┼──────────┤
// │ parse/tiny             │ 0.08ms   │ 0.12ms    │ 1.24MB/s   │ 12450    │
// │ parse/small            │ 0.43ms   │ 0.61ms    │ 0.87MB/s   │ 2321     │
// │ pipeline/medium        │ 2.14ms   │ 2.89ms    │ 1.12MB/s   │ 467      │
// └────────────────────────┴──────────┴───────────┴────────────┴──────────┘`}</code></pre>

      <h2 id="runBenchmark">runBenchmark()</h2>
      <div className="api-method">
        <div className="api-method-header">
          <span className="api-method-name">runBenchmark(options?: BenchmarkOptions): BenchmarkResult</span>
          <span className="api-method-badge">Core</span>
        </div>
        <p>Run the full benchmark suite.</p>
        <dl className="api-params">
          <dt>options.warmupRuns</dt>
          <dd><code>number</code> — Number of warmup iterations (default: 3)</dd>
          <dt>options.iterations</dt>
          <dd><code>number</code> — Number of measured iterations (default: 10)</dd>
          <dt>options.suites</dt>
          <dd><code>string[]</code> — Which suites to run (default: all)</dd>
          <dt>options.documentSizes</dt>
          <dd><code>string[]</code> — Document sizes: tiny, small, medium, large, huge (default: tiny, small, medium, large)</dd>
          <dt>options.profiles</dt>
          <dd><code>string[]</code> — Feature profiles: plain, gfm, full (default: all)</dd>
          <dt>options.timeoutMs</dt>
          <dd><code>number</code> — Timeout per operation in ms (default: 30000)</dd>
        </dl>
      </div>

      <h2>Benchmark Suites</h2>
      <table>
        <thead>
          <tr><th>Suite</th><th>Measures</th></tr>
        </thead>
        <tbody>
          <tr><td><code>tokenize</code></td><td>Block-level tokenization speed</td></tr>
          <tr><td><code>parse</code></td><td>Full AST construction (tokenize + inline parse)</td></tr>
          <tr><td><code>render</code></td><td>AST → HTML rendering (pre-parsed AST)</td></tr>
          <tr><td><code>pipeline</code></td><td>Full pipeline (parse + render)</td></tr>
          <tr><td><code>lint</code></td><td>Linting 16 rules against a pre-parsed AST</td></tr>
          <tr><td><code>format</code></td><td>AST → Markdown formatting (round-trip)</td></tr>
        </tbody>
      </table>

      <h2>Document Sizes</h2>
      <table>
        <thead>
          <tr><th>Size</th><th>Approximate Content</th></tr>
        </thead>
        <tbody>
          <tr><td><code>tiny</code></td><td>~30 bytes — single heading + paragraph</td></tr>
          <tr><td><code>small</code></td><td>~700 bytes — typical README</td></tr>
          <tr><td><code>medium</code></td><td>~5KB — 10-section document with code, tables</td></tr>
          <tr><td><code>large</code></td><td>~18KB — multi-chapter document</td></tr>
          <tr><td><code>huge</code></td><td>~50KB — large reference manual</td></tr>
        </tbody>
      </table>

      <h2 id="compareBenchmarks">Regression Detection</h2>
      <div className="api-method">
        <div className="api-method-header">
          <span className="api-method-name">
            compareBenchmarks(baseline: BenchmarkResult, current: BenchmarkResult): BenchmarkComparison
          </span>
          <span className="api-method-badge">CI</span>
        </div>
        <pre><code>{`import { runBenchmark, compareBenchmarks } from 'markcraft';

// Load baseline from CI artifacts
const baseline = JSON.parse(fs.readFileSync('bench-baseline.json', 'utf8'));

// Run current benchmarks
const current = runBenchmark({ iterations: 20 });

const comparison = compareBenchmarks(baseline, current);

if (comparison.overallStatus === 'regressed') {
  for (const r of comparison.regressions) {
    console.error(
      \`REGRESSION [\${r.severity}]: \${r.suite}/\${r.documentSize} +\${r.changePercent.toFixed(1)}% slower\`
    );
  }
  process.exit(1);
}`}</code></pre>
      </div>

      <h2>Regression Thresholds</h2>
      <table>
        <thead>
          <tr><th>Severity</th><th>Slowdown Threshold</th></tr>
        </thead>
        <tbody>
          <tr><td><code>minor</code></td><td>5–20% slower</td></tr>
          <tr><td><code>major</code></td><td>20–50% slower</td></tr>
          <tr><td><code>critical</code></td><td>&gt; 50% slower</td></tr>
        </tbody>
      </table>

      <h2 id="formatBenchmarkReport">Report Formats</h2>
      <div className="api-method">
        <div className="api-method-header">
          <span className="api-method-name">
            formatBenchmarkReport(result: BenchmarkResult, format?: 'text' | 'json' | 'markdown'): string
          </span>
          <span className="api-method-badge">Formatter</span>
        </div>
        <pre><code>{`// Text table (default) — for local development
const text = formatBenchmarkReport(result, 'text');

// JSON — for saving to CI artifacts
const json = formatBenchmarkReport(result, 'json');
fs.writeFileSync('bench-results.json', json);

// Markdown — for GitHub PR comments
const md = formatBenchmarkReport(result, 'markdown');`}</code></pre>
      </div>

      <h2>BenchmarkResult Structure</h2>
      <pre><code>{`interface BenchmarkResult {
  timestamp: string;
  durationMs: number;
  suites: BenchmarkSuiteResult[];
  environment: {
    nodeVersion: string;
    platform: string;
    arch: string;
    cpuCores: number;
    memoryMB: number;
  };
  summary: {
    totalSuites: number;
    passedSuites: number;
    fastestSuite: string;
    slowestSuite: string;
    overallThroughputMBps: number;
  };
}

interface BenchmarkSuiteResult {
  name: string;        // e.g. 'parse'
  documentSize: string; // e.g. 'medium'
  profile: string;     // e.g. 'gfm'
  medianMs: number;    // Median duration
  meanMs: number;      // Mean duration
  stdDevMs: number;    // Standard deviation
  p95Ms: number;       // 95th percentile duration
  p99Ms: number;       // 99th percentile duration
  throughputMBps: number; // Megabytes per second
  opsPerSecond: number;   // Operations per second
  passed: boolean;
  failureReason?: string;
}`}</code></pre>
    </>
  );
}
