import {
  DocumentNode,
  NodeType,
  HeadingNode,
  LinkNode,
  ImageNode,
  CodeBlockNode,
  TextNode,
} from './types';
import { walk, extractText, collectNodesByType } from './visitors';

export type LintSeverity = 'error' | 'warning' | 'info';

export interface LintMessage {
  ruleId: string;
  severity: LintSeverity;
  message: string;
  nodeType: NodeType;
}

export interface LintResult {
  messages: LintMessage[];
  errorCount: number;
  warningCount: number;
  infoCount: number;
  passed: boolean;
}

export interface LintRuleConfig {
  singleH1: boolean;
  h1First: boolean;
  noSkippedHeadingLevels: boolean;
  maxHeadingDepth: number;
  requireImageAlt: boolean;
  minAltTextLength: number;
  requireLinkTitle: boolean;
  noEmptyLinks: boolean;
  noBareUrls: boolean;
  maxLineLength: number;
  requireCodeLanguage: boolean;
  noEmptyCodeBlocks: boolean;
  maxWordCount: number;
  minWordCount: number;
  consistentListMarkers: boolean;
  noDuplicateHeadings: boolean;
}

const DEFAULT_LINT_CONFIG: LintRuleConfig = {
  singleH1: true,
  h1First: true,
  noSkippedHeadingLevels: true,
  maxHeadingDepth: 6,
  requireImageAlt: true,
  minAltTextLength: 4,
  requireLinkTitle: false,
  noEmptyLinks: true,
  noBareUrls: false,
  maxLineLength: 0,
  requireCodeLanguage: false,
  noEmptyCodeBlocks: true,
  maxWordCount: 0,
  minWordCount: 0,
  consistentListMarkers: true,
  noDuplicateHeadings: true,
};

export function lint(document: DocumentNode, config?: Partial<LintRuleConfig>): LintResult {
  const rules = { ...DEFAULT_LINT_CONFIG, ...config };
  const messages: LintMessage[] = [];

  if (rules.singleH1) checkSingleH1(document, messages);
  if (rules.h1First) checkH1First(document, messages);
  if (rules.noSkippedHeadingLevels) checkHeadingLevels(document, messages);
  if (rules.requireImageAlt) checkImageAlt(document, messages, rules.minAltTextLength);
  if (rules.noEmptyLinks) checkEmptyLinks(document, messages);
  if (rules.requireLinkTitle) checkLinkTitles(document, messages);
  if (rules.requireCodeLanguage) checkCodeLanguage(document, messages);
  if (rules.noEmptyCodeBlocks) checkEmptyCodeBlocks(document, messages);
  if (rules.noDuplicateHeadings) checkDuplicateHeadings(document, messages);
  if (rules.noBareUrls) checkBareUrls(document, messages);
  if (rules.maxWordCount > 0 || rules.minWordCount > 0) {
    checkWordCount(document, messages, rules.minWordCount, rules.maxWordCount);
  }

  const errorCount = messages.filter(m => m.severity === 'error').length;
  const warningCount = messages.filter(m => m.severity === 'warning').length;
  const infoCount = messages.filter(m => m.severity === 'info').length;

  return {
    messages,
    errorCount,
    warningCount,
    infoCount,
    passed: errorCount === 0,
  };
}

function checkSingleH1(doc: DocumentNode, messages: LintMessage[]): void {
  const h1s = collectNodesByType<HeadingNode>(doc, NodeType.Heading)
    .filter(h => h.level === 1);

  if (h1s.length === 0) {
    messages.push({
      ruleId: 'single-h1',
      severity: 'warning',
      message: 'Document has no H1 heading. Consider adding a title.',
      nodeType: NodeType.Document,
    });
  } else if (h1s.length > 1) {
    messages.push({
      ruleId: 'single-h1',
      severity: 'error',
      message: `Document has ${h1s.length} H1 headings. Only one H1 is recommended.`,
      nodeType: NodeType.Heading,
    });
  }
}

function checkH1First(doc: DocumentNode, messages: LintMessage[]): void {
  const headings = collectNodesByType<HeadingNode>(doc, NodeType.Heading);
  if (headings.length > 0 && headings[0].level !== 1) {
    messages.push({
      ruleId: 'h1-first',
      severity: 'warning',
      message: `First heading is H${headings[0].level}, expected H1.`,
      nodeType: NodeType.Heading,
    });
  }
}

function checkHeadingLevels(doc: DocumentNode, messages: LintMessage[]): void {
  const headings = collectNodesByType<HeadingNode>(doc, NodeType.Heading);

  for (let i = 1; i < headings.length; i++) {
    const prev = headings[i - 1].level;
    const curr = headings[i].level;

    // e.g. jumping from h1 straight to h3
    if (curr > prev + 1) {
      const headingText = extractText(headings[i]);
      messages.push({
        ruleId: 'no-skipped-heading-levels',
        severity: 'error',
        message: `Heading level skipped: H${prev} → H${curr} ("${headingText}"). Don't skip heading levels.`,
        nodeType: NodeType.Heading,
      });
    }
  }
}

function checkImageAlt(doc: DocumentNode, messages: LintMessage[], minLength: number): void {
  const images = collectNodesByType<ImageNode>(doc, NodeType.Image);

  for (const img of images) {
    if (!img.alt || img.alt.trim().length === 0) {
      messages.push({
        ruleId: 'require-image-alt',
        severity: 'error',
        message: `Image is missing alt text: ${img.url}`,
        nodeType: NodeType.Image,
      });
    } else if (img.alt.trim().length < minLength) {
      messages.push({
        ruleId: 'require-image-alt',
        severity: 'warning',
        message: `Image alt text is too short (${img.alt.length} chars, minimum ${minLength}): "${img.alt}"`,
        nodeType: NodeType.Image,
      });
    }
  }
}

function checkEmptyLinks(doc: DocumentNode, messages: LintMessage[]): void {
  const links = collectNodesByType<LinkNode>(doc, NodeType.Link);

  for (const link of links) {
    const text = extractText(link);
    if (text.trim().length === 0) {
      messages.push({
        ruleId: 'no-empty-links',
        severity: 'error',
        message: `Link has no visible text: ${link.url}`,
        nodeType: NodeType.Link,
      });
    }

    if (!link.url || link.url.trim().length === 0) {
      messages.push({
        ruleId: 'no-empty-links',
        severity: 'error',
        message: 'Link has an empty URL.',
        nodeType: NodeType.Link,
      });
    }
  }
}

function checkLinkTitles(doc: DocumentNode, messages: LintMessage[]): void {
  const links = collectNodesByType<LinkNode>(doc, NodeType.Link);

  for (const link of links) {
    if (!link.title) {
      const text = extractText(link);
      messages.push({
        ruleId: 'require-link-title',
        severity: 'info',
        message: `Link "${text}" is missing a title attribute.`,
        nodeType: NodeType.Link,
      });
    }
  }
}

function checkCodeLanguage(doc: DocumentNode, messages: LintMessage[]): void {
  const codeBlocks = collectNodesByType<CodeBlockNode>(doc, NodeType.CodeBlock);

  for (const block of codeBlocks) {
    if (!block.language) {
      messages.push({
        ruleId: 'require-code-language',
        severity: 'warning',
        message: 'Code block is missing a language identifier.',
        nodeType: NodeType.CodeBlock,
      });
    }
  }
}

function checkEmptyCodeBlocks(doc: DocumentNode, messages: LintMessage[]): void {
  const codeBlocks = collectNodesByType<CodeBlockNode>(doc, NodeType.CodeBlock);

  for (const block of codeBlocks) {
    if (block.value.trim().length === 0) {
      messages.push({
        ruleId: 'no-empty-code-blocks',
        severity: 'warning',
        message: 'Code block is empty.',
        nodeType: NodeType.CodeBlock,
      });
    }
  }
}

function checkDuplicateHeadings(doc: DocumentNode, messages: LintMessage[]): void {
  const headings = collectNodesByType<HeadingNode>(doc, NodeType.Heading);
  const seen = new Map<string, number>();

  for (const heading of headings) {
    const text = extractText(heading).toLowerCase().trim();
    const count = seen.get(text) || 0;
    seen.set(text, count + 1);

    if (count > 0) {
      messages.push({
        ruleId: 'no-duplicate-headings',
        severity: 'warning',
        message: `Duplicate heading: "${extractText(heading)}"`,
        nodeType: NodeType.Heading,
      });
    }
  }
}

function checkBareUrls(doc: DocumentNode, messages: LintMessage[]): void {
  const URL_PATTERN = /https?:\/\/[^\s<>]+/;

  walk(doc, (node) => {
    if (node.type === NodeType.Text) {
      const text = (node as TextNode).value;
      if (URL_PATTERN.test(text)) {
        messages.push({
          ruleId: 'no-bare-urls',
          severity: 'info',
          message: `Bare URL found in text. Consider using a Markdown link instead.`,
          nodeType: NodeType.Text,
        });
      }
    }
  });
}

function checkWordCount(doc: DocumentNode, messages: LintMessage[], min: number, max: number): void {
  const text = extractText(doc);
  const wordCount = text.split(/\s+/).filter(w => w.length > 0).length;

  if (min > 0 && wordCount < min) {
    messages.push({
      ruleId: 'word-count',
      severity: 'warning',
      message: `Document has ${wordCount} words, minimum is ${min}.`,
      nodeType: NodeType.Document,
    });
  }

  if (max > 0 && wordCount > max) {
    messages.push({
      ruleId: 'word-count',
      severity: 'warning',
      message: `Document has ${wordCount} words, maximum is ${max}.`,
      nodeType: NodeType.Document,
    });
  }
}
