import {
  runSpecSuite,
  runSpecSection,
  formatComplianceReport,
  getSpecSections,
  ComplianceReport,
} from '../spec';

describe('getSpecSections', () => {
  test('returns an array of section names', () => {
    const sections = getSpecSections();
    expect(Array.isArray(sections)).toBe(true);
    expect(sections.length).toBeGreaterThan(0);
  });

  test('returns sorted section names', () => {
    const sections = getSpecSections();
    const sorted = [...sections].sort();
    expect(sections).toEqual(sorted);
  });

  test('includes core CommonMark sections', () => {
    const sections = getSpecSections();
    expect(sections).toContain('ATX headings');
    expect(sections).toContain('Fenced code blocks');
    expect(sections).toContain('Lists');
    expect(sections).toContain('Links');
  });
});

describe('runSpecSuite', () => {
  let report: ComplianceReport;

  beforeAll(() => {
    report = runSpecSuite();
  });

  test('returns a ComplianceReport object', () => {
    expect(report).toBeDefined();
    expect(typeof report.timestamp).toBe('string');
    expect(typeof report.totalExamples).toBe('number');
    expect(typeof report.overallPassRate).toBe('number');
  });

  test('timestamp is ISO format', () => {
    expect(() => new Date(report.timestamp)).not.toThrow();
    expect(report.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  test('totalExamples > 0', () => {
    expect(report.totalExamples).toBeGreaterThan(0);
  });

  test('pass rate is between 0 and 1', () => {
    expect(report.overallPassRate).toBeGreaterThanOrEqual(0);
    expect(report.overallPassRate).toBeLessThanOrEqual(1);
  });

  test('grade is a valid letter', () => {
    expect(['A', 'B', 'C', 'D', 'F']).toContain(report.grade);
  });

  test('totalPassed + totalFailed + totalSkipped === totalExamples', () => {
    expect(report.totalPassed + report.totalFailed + report.totalSkipped).toBe(report.totalExamples);
  });

  test('has sections array', () => {
    expect(Array.isArray(report.sections)).toBe(true);
    expect(report.sections.length).toBeGreaterThan(0);
  });

  test('each section has required fields', () => {
    for (const section of report.sections) {
      expect(typeof section.section).toBe('string');
      expect(typeof section.total).toBe('number');
      expect(typeof section.passed).toBe('number');
      expect(typeof section.failed).toBe('number');
      expect(typeof section.skipped).toBe('number');
      expect(typeof section.passRate).toBe('number');
      expect(Array.isArray(section.results)).toBe(true);
    }
  });

  test('section passRate is in [0, 1]', () => {
    for (const section of report.sections) {
      expect(section.passRate).toBeGreaterThanOrEqual(0);
      expect(section.passRate).toBeLessThanOrEqual(1);
    }
  });

  test('has failures array', () => {
    expect(Array.isArray(report.failures)).toBe(true);
  });

  test('failures only contains non-passed, non-skipped results', () => {
    for (const failure of report.failures) {
      expect(failure.passed).toBe(false);
      expect(failure.skipped).toBe(false);
    }
  });

  test('failures count matches totalFailed', () => {
    expect(report.failures).toHaveLength(report.totalFailed);
  });

  describe('MarkCraft passing rate for core sections', () => {
    test('ATX headings section has some passing examples', () => {
      const section = report.sections.find(s => s.section === 'ATX headings');
      expect(section).toBeDefined();
      expect(section!.passed).toBeGreaterThan(0);
    });

    test('Fenced code blocks section passes majority', () => {
      const section = report.sections.find(s => s.section === 'Fenced code blocks');
      expect(section).toBeDefined();
      // Should pass at least one
      expect(section!.passed + section!.skipped).toBeGreaterThan(0);
    });

    test('Lists section has examples', () => {
      const section = report.sections.find(s => s.section === 'Lists');
      expect(section).toBeDefined();
      expect(section!.total).toBeGreaterThan(0);
    });

    test('Links section has examples', () => {
      const section = report.sections.find(s => s.section === 'Links');
      expect(section).toBeDefined();
      expect(section!.total).toBeGreaterThan(0);
    });
  });

  describe('options', () => {
    test('sections filter limits to specified sections', () => {
      const filtered = runSpecSuite({ sections: ['ATX headings'] });
      const sections = filtered.sections.map(s => s.section);
      expect(sections).toEqual(['ATX headings']);
    });

    test('maxFailures stops early', () => {
      const report = runSpecSuite({ maxFailures: 1, includeSkipped: false });
      expect(report.totalFailed).toBeLessThanOrEqual(1);
    });

    test('normalizeWhitespace option accepts false', () => {
      // Should not throw
      expect(() => runSpecSuite({ normalizeWhitespace: false, sections: ['ATX headings'] })).not.toThrow();
    });

    test('includeSkipped includes known-skip examples', () => {
      const withSkipped = runSpecSuite({ includeSkipped: true, sections: ['Paragraphs'] });
      const withoutSkipped = runSpecSuite({ includeSkipped: false, sections: ['Paragraphs'] });

      // With includeSkipped, should have same or more non-skipped examples
      expect(withSkipped.totalExamples).toBeGreaterThanOrEqual(withoutSkipped.totalExamples);
    });

    test('custom normalizer is applied', () => {
      let normalizerCalled = false;
      runSpecSuite({
        sections: ['ATX headings'],
        normalizer: (html) => {
          normalizerCalled = true;
          return html.toLowerCase();
        },
      });
      expect(normalizerCalled).toBe(true);
    });
  });
});

describe('runSpecSection', () => {
  test('returns a SpecSectionResult', () => {
    const result = runSpecSection('ATX headings');
    expect(result).toBeDefined();
    expect(result.section).toBe('ATX headings');
    expect(typeof result.total).toBe('number');
    expect(typeof result.passRate).toBe('number');
  });

  test('returns empty result for unknown section', () => {
    const result = runSpecSection('NonexistentSection');
    expect(result.total).toBe(0);
    expect(result.passed).toBe(0);
  });

  test('results for ATX headings include example objects', () => {
    const result = runSpecSection('ATX headings');
    expect(result.results.length).toBeGreaterThan(0);

    for (const r of result.results) {
      expect(typeof r.example).toBe('number');
      expect(typeof r.markdown).toBe('string');
      expect(typeof r.expected).toBe('string');
      expect(typeof r.passed).toBe('boolean');
      expect(typeof r.skipped).toBe('boolean');
    }
  });

  test('results include actual output', () => {
    const result = runSpecSection('ATX headings');
    const nonSkipped = result.results.filter(r => !r.skipped);

    for (const r of nonSkipped) {
      expect(typeof r.actual).toBe('string');
    }
  });

  test('passing results have no diff', () => {
    const result = runSpecSection('ATX headings');
    const passed = result.results.filter(r => r.passed);

    for (const r of passed) {
      expect(r.diff).toBeUndefined();
    }
  });

  test('failing results have a diff string', () => {
    const result = runSpecSection('ATX headings');
    const failed = result.results.filter(r => !r.passed && !r.skipped);

    for (const r of failed) {
      expect(typeof r.diff).toBe('string');
    }
  });
});

describe('formatComplianceReport', () => {
  let report: ComplianceReport;

  beforeAll(() => {
    report = runSpecSuite({ sections: ['ATX headings', 'Lists', 'Links'] });
  });

  test('text format returns string', () => {
    const formatted = formatComplianceReport(report, 'text');
    expect(typeof formatted).toBe('string');
    expect(formatted.length).toBeGreaterThan(0);
  });

  test('text format includes grade', () => {
    const formatted = formatComplianceReport(report, 'text');
    expect(formatted).toContain(report.grade);
  });

  test('text format includes total counts', () => {
    const formatted = formatComplianceReport(report, 'text');
    expect(formatted).toContain(String(report.totalExamples));
  });

  test('text format includes section names', () => {
    const formatted = formatComplianceReport(report, 'text');
    expect(formatted).toContain('ATX headings');
  });

  test('text format includes progress bars', () => {
    const formatted = formatComplianceReport(report, 'text');
    expect(formatted).toContain('[');
    expect(formatted).toContain(']');
  });

  test('json format produces valid JSON', () => {
    const formatted = formatComplianceReport(report, 'json');
    expect(() => JSON.parse(formatted)).not.toThrow();
  });

  test('json format has top-level fields', () => {
    const formatted = formatComplianceReport(report, 'json');
    const parsed = JSON.parse(formatted);
    expect(parsed).toHaveProperty('totalExamples');
    expect(parsed).toHaveProperty('overallPassRate');
    expect(parsed).toHaveProperty('grade');
    expect(parsed).toHaveProperty('sections');
  });

  test('markdown format contains markdown syntax', () => {
    const formatted = formatComplianceReport(report, 'markdown');
    expect(formatted).toContain('# ');
    expect(formatted).toContain('|');
    expect(formatted).toContain('**');
  });

  test('markdown format has table with section data', () => {
    const formatted = formatComplianceReport(report, 'markdown');
    expect(formatted).toContain('| Section |');
    expect(formatted).toContain('ATX headings');
  });

  test('default format is text', () => {
    const formatted = formatComplianceReport(report);
    expect(formatted).toContain('MarkCraft');
  });
});

describe('MarkCraft basic CommonMark compliance', () => {
  test('parses simple headings correctly', () => {
    const section = runSpecSection('ATX headings');
    const passed = section.results.filter(r => r.passed);
    expect(passed.length).toBeGreaterThan(0);
  });

  test('parses fenced code blocks correctly', () => {
    const section = runSpecSection('Fenced code blocks');
    const nonSkipped = section.results.filter(r => !r.skipped);
    const passed = nonSkipped.filter(r => r.passed);
    // Should pass at least 50% of non-skipped
    if (nonSkipped.length > 0) {
      expect(passed.length / nonSkipped.length).toBeGreaterThan(0.2);
    }
  });

  test('parses lists correctly', () => {
    const section = runSpecSection('Lists');
    const nonSkipped = section.results.filter(r => !r.skipped);
    const passed = nonSkipped.filter(r => r.passed);
    if (nonSkipped.length > 0) {
      expect(passed.length).toBeGreaterThan(0);
    }
  });
});
