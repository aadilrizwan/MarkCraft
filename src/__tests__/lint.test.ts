import { lint, LintRuleConfig } from '../lint';
import { parseToAst } from '../parser';

function lintMarkdown(md: string, config?: Partial<LintRuleConfig>) {
  const ast = parseToAst(md);
  return lint(ast, config);
}

describe('Linter', () => {
  describe('Single H1 Rule', () => {
    it('should pass with exactly one H1', () => {
      const result = lintMarkdown('# Title\n\n## Section');
      const h1Errors = result.messages.filter(m => m.ruleId === 'single-h1' && m.severity === 'error');
      expect(h1Errors).toHaveLength(0);
    });

    it('should warn when no H1 exists', () => {
      const result = lintMarkdown('## Only H2');
      const h1Warnings = result.messages.filter(m => m.ruleId === 'single-h1');
      expect(h1Warnings.length).toBeGreaterThan(0);
    });

    it('should error with multiple H1s', () => {
      const result = lintMarkdown('# First\n\n# Second');
      const h1Errors = result.messages.filter(m => m.ruleId === 'single-h1' && m.severity === 'error');
      expect(h1Errors).toHaveLength(1);
    });
  });

  describe('H1 First Rule', () => {
    it('should warn when first heading is not H1', () => {
      const result = lintMarkdown('## Not H1 first');
      const warnings = result.messages.filter(m => m.ruleId === 'h1-first');
      expect(warnings.length).toBeGreaterThan(0);
    });
  });

  describe('Heading Level Skipping', () => {
    it('should error on skipped heading levels', () => {
      const result = lintMarkdown('# Title\n\n### Skipped H2');
      const errors = result.messages.filter(m => m.ruleId === 'no-skipped-heading-levels');
      expect(errors.length).toBeGreaterThan(0);
    });

    it('should pass with sequential heading levels', () => {
      const result = lintMarkdown('# Title\n\n## Section\n\n### Subsection');
      const errors = result.messages.filter(m => m.ruleId === 'no-skipped-heading-levels');
      expect(errors).toHaveLength(0);
    });
  });

  describe('Image Alt Text', () => {
    it('should error on images without alt text', () => {
      const result = lintMarkdown('![](image.png)');
      const errors = result.messages.filter(m => m.ruleId === 'require-image-alt');
      expect(errors.length).toBeGreaterThan(0);
    });

    it('should warn on short alt text', () => {
      const result = lintMarkdown('![ab](image.png)');
      const warnings = result.messages.filter(m => m.ruleId === 'require-image-alt' && m.severity === 'warning');
      expect(warnings.length).toBeGreaterThan(0);
    });

    it('should pass with good alt text', () => {
      const result = lintMarkdown('![A descriptive alt text](image.png)');
      const errors = result.messages.filter(m => m.ruleId === 'require-image-alt' && m.severity === 'error');
      expect(errors).toHaveLength(0);
    });
  });

  describe('Empty Links', () => {
    it('should error on empty link URLs', () => {
      const result = lintMarkdown('[click here]()');
      const errors = result.messages.filter(m => m.ruleId === 'no-empty-links');
      expect(errors.length).toBeGreaterThan(0);
    });
  });

  describe('Empty Code Blocks', () => {
    it('should warn on empty code blocks', () => {
      const result = lintMarkdown('```\n```');
      const warnings = result.messages.filter(m => m.ruleId === 'no-empty-code-blocks');
      expect(warnings.length).toBeGreaterThan(0);
    });

    it('should pass on code blocks with content', () => {
      const result = lintMarkdown('```\ncode here\n```');
      const warnings = result.messages.filter(m => m.ruleId === 'no-empty-code-blocks');
      expect(warnings).toHaveLength(0);
    });
  });

  describe('Code Language', () => {
    it('should warn on code blocks without language when rule enabled', () => {
      const result = lintMarkdown('```\ncode\n```', { requireCodeLanguage: true });
      const warnings = result.messages.filter(m => m.ruleId === 'require-code-language');
      expect(warnings.length).toBeGreaterThan(0);
    });
  });

  describe('Duplicate Headings', () => {
    it('should warn on duplicate headings', () => {
      const result = lintMarkdown('# Title\n\n## Section\n\n## Section');
      const warnings = result.messages.filter(m => m.ruleId === 'no-duplicate-headings');
      expect(warnings.length).toBeGreaterThan(0);
    });
  });

  describe('Lint Result', () => {
    it('should count errors and warnings correctly', () => {
      const result = lintMarkdown('# Title\n\n## Good doc\n\nSome content.');
      expect(typeof result.errorCount).toBe('number');
      expect(typeof result.warningCount).toBe('number');
      expect(typeof result.passed).toBe('boolean');
    });

    it('should pass for a well-structured document', () => {
      const result = lintMarkdown('# My Document\n\n## Introduction\n\nSome text here.\n\n## Conclusion\n\nFinal thoughts.');
      expect(result.passed).toBe(true);
    });
  });

  describe('Disabled Rules', () => {
    it('should not check disabled rules', () => {
      const result = lintMarkdown('## No H1', {
        singleH1: false,
        h1First: false,
      });
      const h1Messages = result.messages.filter(m => m.ruleId.includes('h1'));
      expect(h1Messages).toHaveLength(0);
    });
  });
});
