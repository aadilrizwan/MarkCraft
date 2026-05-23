import {
  runBenchmark,
  compareBenchmarks,
  formatBenchmarkReport,
  BenchmarkResult,
} from '../bench';

// Use very small benchmark settings so tests run fast
const FAST_OPTIONS = {
  warmupRuns: 1,
  iterations: 3,
  documentSizes: ['tiny' as const, 'small' as const],
  profiles: ['plain' as const],
  suites: ['parse' as const, 'pipeline' as const],
};

describe('runBenchmark', () => {
  test('returns a BenchmarkResult object', () => {
    const result = runBenchmark(FAST_OPTIONS);
    expect(result).toBeDefined();
    expect(typeof result.timestamp).toBe('string');
    expect(typeof result.durationMs).toBe('number');
    expect(Array.isArray(result.suites)).toBe(true);
  });

  test('timestamp is ISO 8601 format', () => {
    const result = runBenchmark(FAST_OPTIONS);
    expect(() => new Date(result.timestamp)).not.toThrow();
    expect(result.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  test('durationMs is positive', () => {
    const result = runBenchmark(FAST_OPTIONS);
    expect(result.durationMs).toBeGreaterThan(0);
  });

  test('has environment metadata', () => {
    const result = runBenchmark(FAST_OPTIONS);
    expect(result.environment).toBeDefined();
    expect(result.environment.nodeVersion).toMatch(/^v\d+/);
    expect(typeof result.environment.cpuCores).toBe('number');
    expect(result.environment.cpuCores).toBeGreaterThan(0);
  });

  test('has summary', () => {
    const result = runBenchmark(FAST_OPTIONS);
    expect(result.summary).toBeDefined();
    expect(result.summary.totalSuites).toBeGreaterThan(0);
    expect(typeof result.summary.overallThroughputMBps).toBe('number');
  });

  test('suite count matches options', () => {
    const result = runBenchmark(FAST_OPTIONS);
    const expected = FAST_OPTIONS.suites.length *
      FAST_OPTIONS.documentSizes.length *
      FAST_OPTIONS.profiles.length;
    expect(result.suites).toHaveLength(expected);
  });

  describe('suite results', () => {
    let result: BenchmarkResult;

    beforeAll(() => {
      result = runBenchmark(FAST_OPTIONS);
    });

    test('suites have medianMs', () => {
      for (const suite of result.suites) {
        if (suite.passed) {
          expect(suite.medianMs).toBeGreaterThanOrEqual(0);
        }
      }
    });

    test('suites have meanMs', () => {
      for (const suite of result.suites) {
        if (suite.passed) {
          expect(typeof suite.meanMs).toBe('number');
        }
      }
    });

    test('suites have throughputMBps', () => {
      for (const suite of result.suites) {
        if (suite.passed) {
          expect(suite.throughputMBps).toBeGreaterThanOrEqual(0);
        }
      }
    });

    test('suites have opsPerSecond', () => {
      for (const suite of result.suites) {
        if (suite.passed) {
          expect(suite.opsPerSecond).toBeGreaterThan(0);
        }
      }
    });

    test('p95 >= p50 (median)', () => {
      for (const suite of result.suites) {
        if (suite.passed && suite.samples.length > 1) {
          expect(suite.p95Ms).toBeGreaterThanOrEqual(suite.medianMs);
        }
      }
    });

    test('p99 >= p95', () => {
      for (const suite of result.suites) {
        if (suite.passed && suite.samples.length > 1) {
          expect(suite.p99Ms).toBeGreaterThanOrEqual(suite.p95Ms);
        }
      }
    });

    test('samples have inputBytes', () => {
      for (const suite of result.suites) {
        if (suite.passed && suite.samples.length > 0) {
          expect(suite.samples[0].inputBytes).toBeGreaterThan(0);
        }
      }
    });

    test('samples have throughputBps', () => {
      for (const suite of result.suites) {
        if (suite.passed && suite.samples.length > 0) {
          expect(suite.samples[0].throughputBps).toBeGreaterThan(0);
        }
      }
    });
  });

  test('runs lint suite without error', () => {
    const result = runBenchmark({
      ...FAST_OPTIONS,
      suites: ['lint'],
    });

    const passed = result.suites.filter(s => s.passed);
    expect(passed.length).toBeGreaterThan(0);
  });

  test('runs format suite without error', () => {
    const result = runBenchmark({
      ...FAST_OPTIONS,
      suites: ['format'],
    });

    const passed = result.suites.filter(s => s.passed);
    expect(passed.length).toBeGreaterThan(0);
  });

  test('runs tokenize suite without error', () => {
    const result = runBenchmark({
      ...FAST_OPTIONS,
      suites: ['tokenize'],
    });

    const passed = result.suites.filter(s => s.passed);
    expect(passed.length).toBeGreaterThan(0);
  });

  test('runs render suite without error', () => {
    const result = runBenchmark({
      ...FAST_OPTIONS,
      suites: ['render'],
    });

    const passed = result.suites.filter(s => s.passed);
    expect(passed.length).toBeGreaterThan(0);
  });
});

describe('compareBenchmarks', () => {
  let baseline: BenchmarkResult;
  let current: BenchmarkResult;

  beforeAll(() => {
    baseline = runBenchmark(FAST_OPTIONS);
    current = runBenchmark(FAST_OPTIONS);
  });

  test('returns comparison object', () => {
    const comparison = compareBenchmarks(baseline, current);
    expect(comparison).toBeDefined();
    expect(comparison.baseline).toBe(baseline);
    expect(comparison.current).toBe(current);
  });

  test('has regressions array', () => {
    const comparison = compareBenchmarks(baseline, current);
    expect(Array.isArray(comparison.regressions)).toBe(true);
  });

  test('has improvements array', () => {
    const comparison = compareBenchmarks(baseline, current);
    expect(Array.isArray(comparison.improvements)).toBe(true);
  });

  test('has unchanged array', () => {
    const comparison = compareBenchmarks(baseline, current);
    expect(Array.isArray(comparison.unchanged)).toBe(true);
  });

  test('overallStatus is one of the valid values', () => {
    const comparison = compareBenchmarks(baseline, current);
    expect(['improved', 'regressed', 'neutral']).toContain(comparison.overallStatus);
  });

  test('compares same result as neutral or improved', () => {
    const comparison = compareBenchmarks(baseline, baseline);
    // Comparing a result with itself should have no regressions
    expect(comparison.regressions).toHaveLength(0);
  });
});

describe('formatBenchmarkReport', () => {
  let result: BenchmarkResult;

  beforeAll(() => {
    result = runBenchmark(FAST_OPTIONS);
  });

  test('text format returns string', () => {
    const report = formatBenchmarkReport(result, 'text');
    expect(typeof report).toBe('string');
    expect(report.length).toBeGreaterThan(0);
  });

  test('text format includes benchmark header', () => {
    const report = formatBenchmarkReport(result, 'text');
    expect(report).toContain('MarkCraft');
    expect(report).toContain('Benchmark');
  });

  test('text format includes suite names', () => {
    const report = formatBenchmarkReport(result, 'text');
    expect(report).toContain('parse');
  });

  test('json format returns valid JSON', () => {
    const report = formatBenchmarkReport(result, 'json');
    expect(() => JSON.parse(report)).not.toThrow();
  });

  test('json format contains expected fields', () => {
    const report = formatBenchmarkReport(result, 'json');
    const parsed = JSON.parse(report);
    expect(parsed).toHaveProperty('timestamp');
    expect(parsed).toHaveProperty('suites');
    expect(parsed).toHaveProperty('environment');
  });

  test('markdown format returns string with markdown syntax', () => {
    const report = formatBenchmarkReport(result, 'markdown');
    expect(report).toContain('# ');
    expect(report).toContain('|');
    expect(report).toContain('**');
  });

  test('default format is text', () => {
    const report = formatBenchmarkReport(result);
    expect(report).toContain('MarkCraft');
  });

  test('summary includes pass count', () => {
    const report = formatBenchmarkReport(result, 'text');
    expect(report).toMatch(/\d+\/\d+/);
  });
});
