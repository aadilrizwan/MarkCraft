import { parse, parseToAst } from './parser';
import { renderToHtml } from './renderer';
import { formatMarkdown } from './formatter';
import { lint } from './lint';
import { tokenize } from './tokenizer';

// Public Types

export interface BenchmarkOptions {
  warmupRuns?: number;
  iterations?: number;
  suites?: BenchmarkSuiteName[];
  documentSizes?: ('tiny' | 'small' | 'medium' | 'large' | 'huge')[];
  profiles?: ('plain' | 'gfm' | 'full')[];
  timeoutMs?: number;
}

export type BenchmarkSuiteName =
  | 'parse'
  | 'tokenize'
  | 'render'
  | 'pipeline'
  | 'lint'
  | 'format';

export interface BenchmarkSample {
  durationMs: number;
  inputBytes: number;
  throughputBps: number;
  opsPerSecond: number;
}

export interface BenchmarkSuiteResult {
  name: BenchmarkSuiteName;
  documentSize: string;
  profile: string;
  samples: BenchmarkSample[];
  medianMs: number;
  meanMs: number;
  stdDevMs: number;
  p95Ms: number;
  p99Ms: number;
  throughputMBps: number;
  opsPerSecond: number;
  passed: boolean;
  failureReason?: string;
}

export interface BenchmarkResult {
  timestamp: string;
  durationMs: number;
  suites: BenchmarkSuiteResult[];
  environment: BenchmarkEnvironment;
  summary: BenchmarkSummary;
}

export interface BenchmarkEnvironment {
  nodeVersion: string;
  platform: string;
  arch: string;
  cpuCores: number;
  memoryMB: number;
}

export interface BenchmarkSummary {
  totalSuites: number;
  passedSuites: number;
  failedSuites: number;
  fastestSuite: string;
  slowestSuite: string;
  overallThroughputMBps: number;
}

export interface BenchmarkComparison {
  baseline: BenchmarkResult;
  current: BenchmarkResult;
  regressions: RegressionEntry[];
  improvements: RegressionEntry[];
  unchanged: string[];
  overallStatus: 'improved' | 'regressed' | 'neutral';
}

export interface RegressionEntry {
  suite: string;
  documentSize: string;
  profile: string;
  baselineMs: number;
  currentMs: number;
  // Percentage change (positive = slower, negative = faster)
  changePercent: number;
  severity: 'critical' | 'major' | 'minor';
}

//  Document Fixtures

const TINY_DOC = `# Hello World

A short paragraph.
`;

const SMALL_DOC = `# Introduction to MarkCraft

MarkCraft is a **lightweight**, zero-dependency Markdown processor written in TypeScript.
It supports the full GitHub Flavored Markdown specification.

## Features

- Block-level parsing (headings, paragraphs, lists, tables, code blocks)
- Inline parsing (bold, italic, strikethrough, links, images)
- Plugin system with lifecycle hooks
- Markdown linter with 16 configurable rules
- Round-trip Markdown formatter
- Syntax highlighting for 10 languages

## Installation

\`\`\`bash
npm install markcraft
\`\`\`

## Quick Start

\`\`\`typescript
import { parse } from 'markcraft';

const html = parse('# Hello **World**');
console.log(html); // <h1>Hello <strong>World</strong></h1>
\`\`\`

> **Note**: MarkCraft is tree-shakeable. Import only what you need.
`;

function generateMediumDoc(): string {
  const sections: string[] = [];
  const topics = ['Architecture', 'Configuration', 'Plugins', 'Linting', 'Formatting', 'Performance', 'Security', 'Testing', 'Deployment', 'Migration'];

  for (let i = 0; i < topics.length; i++) {
    const topic = topics[i];
    sections.push(`## ${i + 1}. ${topic}\n`);
    sections.push(`This section covers ${topic.toLowerCase()} in depth. Understanding ${topic.toLowerCase()} is essential for building robust Markdown processing pipelines.\n`);
    sections.push(`### Overview\n`);
    sections.push(`The ${topic.toLowerCase()} system in MarkCraft provides a flexible and extensible way to customize the parsing and rendering pipeline. Here we explore the key concepts and patterns.\n`);
    sections.push(`| Feature | Status | Notes |\n|---------|--------|---------|\n| Basic ${topic} | ✅ Stable | Core API |\n| Advanced ${topic} | ✅ Stable | Requires v2+ |\n| Experimental | 🧪 Beta | May change |\n`);
    sections.push(`\`\`\`typescript\n// ${topic} example\nimport { ${topic.toLowerCase()}Options } from 'markcraft';\n\nconst config = {\n  enabled: true,\n  strict: false,\n  level: ${i + 1},\n};\n\`\`\`\n`);
    sections.push(`---\n`);
  }

  return `# MarkCraft Comprehensive Guide\n\n` + sections.join('\n');
}

function generateLargeDoc(): string {
  return generateMediumDoc().repeat(3) + '\n' + Array.from({ length: 20 }, (_, i) =>
    `## Appendix ${String.fromCharCode(65 + i)}\n\nDetailed appendix content for section ${i + 1}. This section contains extensive documentation, examples, and reference material.\n\n` +
    `\`\`\`javascript\nconst example${i} = {\n  section: ${i + 1},\n  content: 'Appendix content',\n  items: [${Array.from({ length: 5 }, (_, j) => `'item-${j}'`).join(', ')}],\n};\n\`\`\`\n`
  ).join('\n');
}

function generateHugeDoc(): string {
  return generateLargeDoc().repeat(2) + '\n' + Array.from({ length: 50 }, (_, i) =>
    `### Deep Section ${i + 1}\n\nContent for deep section ${i + 1}. ` +
    'Lorem ipsum dolor sit amet, consectetur adipiscing elit. '.repeat(5) + '\n'
  ).join('\n');
}

const DOCUMENTS: Record<string, string> = {
  tiny: TINY_DOC,
  small: SMALL_DOC,
  medium: generateMediumDoc(),
  large: generateLargeDoc(),
  huge: generateHugeDoc(),
};

//  Benchmark Runner

const DEFAULT_OPTIONS: Required<BenchmarkOptions> = {
  warmupRuns: 3,
  iterations: 10,
  suites: ['parse', 'tokenize', 'render', 'pipeline', 'lint', 'format'],
  documentSizes: ['tiny', 'small', 'medium', 'large'],
  profiles: ['plain', 'gfm', 'full'],
  timeoutMs: 30000,
};

// Run the full benchmark suite.

export function runBenchmark(options?: BenchmarkOptions): BenchmarkResult {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const startTime = Date.now();
  const suiteResults: BenchmarkSuiteResult[] = [];

  for (const suiteName of opts.suites) {
    for (const docSize of opts.documentSizes) {
      for (const profile of opts.profiles) {
        const doc = DOCUMENTS[docSize] ?? SMALL_DOC;
        const result = runSingleSuite(suiteName, doc, docSize, profile, opts);
        suiteResults.push(result);
      }
    }
  }

  const env = collectEnvironment();
  const summary = buildSummary(suiteResults);

  return {
    timestamp: new Date().toISOString(),
    durationMs: Date.now() - startTime,
    suites: suiteResults,
    environment: env,
    summary,
  };
}

function runSingleSuite(
  name: BenchmarkSuiteName,
  doc: string,
  docSize: string,
  profile: string,
  opts: Required<BenchmarkOptions>,
): BenchmarkSuiteResult {
  const inputBytes = Buffer.byteLength(doc, 'utf8');
  const operation = getOperation(name, doc);

  // Warmup
  for (let i = 0; i < opts.warmupRuns; i++) {
    try { operation(); } catch { /* ignore warmup errors */ }
  }

  // Measured runs
  const samples: BenchmarkSample[] = [];
  const deadline = Date.now() + opts.timeoutMs;

  for (let i = 0; i < opts.iterations; i++) {
    if (Date.now() > deadline) break;

    const t0 = performance.now();
    try {
      operation();
    } catch (err) {
      return makeFailedResult(name, docSize, profile, String(err));
    }
    const durationMs = performance.now() - t0;

    const throughputBps = durationMs > 0 ? (inputBytes / durationMs) * 1000 : Infinity;
    const opsPerSecond = durationMs > 0 ? 1000 / durationMs : Infinity;

    samples.push({ durationMs, inputBytes, throughputBps, opsPerSecond });
  }

  if (samples.length === 0) {
    return makeFailedResult(name, docSize, profile, 'No samples collected');
  }

  const durations = samples.map(s => s.durationMs).sort((a, b) => a - b);
  const meanMs = durations.reduce((a, b) => a + b, 0) / durations.length;
  const variance = durations.reduce((a, b) => a + Math.pow(b - meanMs, 2), 0) / durations.length;

  return {
    name,
    documentSize: docSize,
    profile,
    samples,
    medianMs: percentile(durations, 50),
    meanMs,
    stdDevMs: Math.sqrt(variance),
    p95Ms: percentile(durations, 95),
    p99Ms: percentile(durations, 99),
    throughputMBps: (samples.reduce((a, s) => a + s.throughputBps, 0) / samples.length) / (1024 * 1024),
    opsPerSecond: samples.reduce((a, s) => a + s.opsPerSecond, 0) / samples.length,
    passed: true,
  };
}

function getOperation(suite: BenchmarkSuiteName, doc: string): () => void {
  switch (suite) {
    case 'tokenize':
      return () => tokenize(doc);
    case 'parse':
      return () => parseToAst(doc);
    case 'render': {
      const ast = parseToAst(doc);
      return () => renderToHtml(ast);
    }
    case 'pipeline':
      return () => parse(doc);
    case 'lint': {
      const ast = parseToAst(doc);
      return () => lint(ast);
    }
    case 'format': {
      const ast = parseToAst(doc);
      return () => formatMarkdown(ast);
    }
  }
}

function makeFailedResult(
  name: BenchmarkSuiteName,
  documentSize: string,
  profile: string,
  reason: string,
): BenchmarkSuiteResult {
  return {
    name,
    documentSize,
    profile,
    samples: [],
    medianMs: 0,
    meanMs: 0,
    stdDevMs: 0,
    p95Ms: 0,
    p99Ms: 0,
    throughputMBps: 0,
    opsPerSecond: 0,
    passed: false,
    failureReason: reason,
  };
}

function percentile(sortedArr: number[], p: number): number {
  if (sortedArr.length === 0) return 0;
  const idx = Math.ceil((p / 100) * sortedArr.length) - 1;
  return sortedArr[Math.max(0, Math.min(idx, sortedArr.length - 1))];
}

function collectEnvironment(): BenchmarkEnvironment {
  return {
    nodeVersion: process.version,
    platform: process.platform,
    arch: process.arch,
    cpuCores: require('os').cpus().length,
    memoryMB: Math.round(require('os').totalmem() / (1024 * 1024)),
  };
}

function buildSummary(suites: BenchmarkSuiteResult[]): BenchmarkSummary {
  const passed = suites.filter(s => s.passed);
  const failed = suites.filter(s => !s.passed);

  const fastest = passed.reduce((a, b) => a.medianMs < b.medianMs ? a : b, passed[0] ?? suites[0]);
  const slowest = passed.reduce((a, b) => a.medianMs > b.medianMs ? a : b, passed[0] ?? suites[0]);

  const overallThroughput = passed.length > 0
    ? passed.reduce((a, s) => a + s.throughputMBps, 0) / passed.length
    : 0;

  return {
    totalSuites: suites.length,
    passedSuites: passed.length,
    failedSuites: failed.length,
    fastestSuite: fastest ? `${fastest.name}/${fastest.documentSize}` : 'N/A',
    slowestSuite: slowest ? `${slowest.name}/${slowest.documentSize}` : 'N/A',
    overallThroughputMBps: overallThroughput,
  };
}

//  Comparison

const REGRESSION_THRESHOLD_MINOR = 5;   // 5% slower
const REGRESSION_THRESHOLD_MAJOR = 20;  
const REGRESSION_THRESHOLD_CRITICAL = 50; 
// Compare two benchmark results to detect regressions.
export function compareBenchmarks(
  baseline: BenchmarkResult,
  current: BenchmarkResult,
): BenchmarkComparison {
  const regressions: RegressionEntry[] = [];
  const improvements: RegressionEntry[] = [];
  const unchanged: string[] = [];

  for (const currentSuite of current.suites) {
    const baselineSuite = baseline.suites.find(
      s => s.name === currentSuite.name &&
        s.documentSize === currentSuite.documentSize &&
        s.profile === currentSuite.profile
    );

    if (!baselineSuite || !currentSuite.passed || !baselineSuite.passed) continue;

    const change = ((currentSuite.medianMs - baselineSuite.medianMs) / baselineSuite.medianMs) * 100;
    const key = `${currentSuite.name}/${currentSuite.documentSize}/${currentSuite.profile}`;

    if (Math.abs(change) < REGRESSION_THRESHOLD_MINOR) {
      unchanged.push(key);
      continue;
    }

    const entry: RegressionEntry = {
      suite: currentSuite.name,
      documentSize: currentSuite.documentSize,
      profile: currentSuite.profile,
      baselineMs: baselineSuite.medianMs,
      currentMs: currentSuite.medianMs,
      changePercent: change,
      severity: Math.abs(change) >= REGRESSION_THRESHOLD_CRITICAL
        ? 'critical'
        : Math.abs(change) >= REGRESSION_THRESHOLD_MAJOR
          ? 'major'
          : 'minor',
    };

    if (change > 0) {
      regressions.push(entry);
    } else {
      improvements.push(entry);
    }
  }

  const overallStatus = regressions.some(r => r.severity === 'critical' || r.severity === 'major')
    ? 'regressed'
    : improvements.length > regressions.length
      ? 'improved'
      : 'neutral';

  return { baseline, current, regressions, improvements, unchanged, overallStatus };
}

//  Report Formatter

// Format a benchmark result as a human-readable string.

export function formatBenchmarkReport(
  result: BenchmarkResult,
  format: 'text' | 'json' | 'markdown' = 'text',
): string {
  switch (format) {
    case 'json':
      return JSON.stringify(result, null, 2);
    case 'markdown':
      return formatMarkdownReport(result);
    default:
      return formatTextReport(result);
  }
}

function formatTextReport(result: BenchmarkResult): string {
  const lines: string[] = [];

  lines.push('╔══════════════════════════════════════════════════════╗');
  lines.push('║          MarkCraft Benchmark Results                 ║');
  lines.push('╚══════════════════════════════════════════════════════╝');
  lines.push('');
  lines.push(`Timestamp : ${result.timestamp}`);
  lines.push(`Duration  : ${result.durationMs}ms`);
  lines.push(`Node.js   : ${result.environment.nodeVersion}`);
  lines.push(`Platform  : ${result.environment.platform}/${result.environment.arch}`);
  lines.push(`CPU Cores : ${result.environment.cpuCores}`);
  lines.push('');

  lines.push('┌────────────────────────┬──────────┬───────────┬────────────┬──────────┐');
  lines.push('│ Suite/Size/Profile     │ Median   │ P95       │ Throughput │ Ops/s    │');
  lines.push('├────────────────────────┼──────────┼───────────┼────────────┼──────────┤');

  for (const suite of result.suites) {
    if (!suite.passed) {
      const label = `${suite.name}/${suite.documentSize}`.padEnd(22);
      lines.push(`│ ${label} │ FAILED   │ FAILED    │ FAILED     │ FAILED   │`);
      continue;
    }
    const label = `${suite.name}/${suite.documentSize}`.padEnd(22);
    const median = `${suite.medianMs.toFixed(2)}ms`.padEnd(8);
    const p95 = `${suite.p95Ms.toFixed(2)}ms`.padEnd(9);
    const tput = `${suite.throughputMBps.toFixed(2)}MB/s`.padEnd(10);
    const ops = `${Math.round(suite.opsPerSecond)}`.padEnd(8);
    lines.push(`│ ${label} │ ${median} │ ${p95} │ ${tput} │ ${ops} │`);
  }

  lines.push('└────────────────────────┴──────────┴───────────┴────────────┴──────────┘');
  lines.push('');

  const { summary } = result;
  lines.push(`✅ ${summary.passedSuites}/${summary.totalSuites} suites passed`);
  lines.push(`⚡ Fastest: ${summary.fastestSuite}`);
  lines.push(`🐢 Slowest: ${summary.slowestSuite}`);
  lines.push(`📊 Avg Throughput: ${summary.overallThroughputMBps.toFixed(2)} MB/s`);

  return lines.join('\n');
}

function formatMarkdownReport(result: BenchmarkResult): string {
  const lines: string[] = [];

  lines.push('# MarkCraft Benchmark Report\n');
  lines.push(`**Date**: ${result.timestamp}  `);
  lines.push(`**Duration**: ${result.durationMs}ms  `);
  lines.push(`**Node.js**: ${result.environment.nodeVersion}  `);
  lines.push(`**Platform**: ${result.environment.platform}/${result.environment.arch}  `);
  lines.push('');

  lines.push('## Results\n');
  lines.push('| Suite | Size | Median | P95 | Throughput | Ops/s | Status |');
  lines.push('|-------|------|--------|-----|------------|-------|--------|');

  for (const suite of result.suites) {
    if (!suite.passed) {
      lines.push(`| ${suite.name} | ${suite.documentSize} | — | — | — | — | ❌ FAILED |`);
      continue;
    }
    const status = suite.passed ? '✅' : '❌';
    lines.push(
      `| ${suite.name} | ${suite.documentSize} | ${suite.medianMs.toFixed(2)}ms | ` +
      `${suite.p95Ms.toFixed(2)}ms | ${suite.throughputMBps.toFixed(2)} MB/s | ` +
      `${Math.round(suite.opsPerSecond)} | ${status} |`
    );
  }

  lines.push('');
  lines.push('## Summary\n');
  lines.push(`- **Passed**: ${result.summary.passedSuites}/${result.summary.totalSuites}`);
  lines.push(`- **Fastest**: ${result.summary.fastestSuite}`);
  lines.push(`- **Slowest**: ${result.summary.slowestSuite}`);
  lines.push(`- **Average Throughput**: ${result.summary.overallThroughputMBps.toFixed(2)} MB/s`);

  return lines.join('\n');
}
