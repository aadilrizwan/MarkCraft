//  Core pipeline
export { parse, parseToAst } from './parser';
export { tokenize } from './tokenizer';
export { parseInline } from './inline-parser';
export { renderToHtml } from './renderer';
export * from './types';
export {
  walk,
  visit,
  transform,
  cloneNode,
  removeNodesByType,
  replaceNodesByType,
  collectNodesByType,
  extractText,
  countNodes,
  maxDepth,
  getAstStats,
  mapTree,
  filterTree,
  foldTree,
  findNode,
  findAllNodes,
  breadthFirstWalk,
  replaceNode,
  selectByPath,
} from './visitors';
export type { VisitorCallback, NodeVisitors, AstStats, FoldCallback } from './visitors';

export { lint } from './lint';
export type { LintResult, LintMessage, LintSeverity, LintRuleConfig } from './lint';

export { formatMarkdown } from './formatter';
export type { FormatterOptions } from './formatter';
export { renderToText, renderToAnsi } from './text-renderer';
export type { TextRenderOptions, AnsiRenderOptions } from './text-renderer';

export {
  sanitizeHtml,
  sanitizeHtmlStrict,
  isSafeUrl,
  isSafeTag,
  isSafeAttribute,
  createSanitizer,
} from './sanitizer';
export type { SanitizerConfig } from './sanitizer';
export {
  PluginManager,
  createExternalLinksPlugin,
  createClassPrefixPlugin,
  createNoImagesPlugin,
  createResponsiveTablesPlugin,
  createHeadingAnchorsPlugin,
} from './plugins';
export type { Plugin, PluginHooks, PluginPhase } from './plugins';

export {
  highlight,
  tokenizeCode,
  renderHighlighted,
  createHighlightPlugin,
  getSupportedLanguages,
  registerLanguage,
} from './highlight';
export type {
  HighlightToken,
  HighlightOptions,
  LanguageGrammar,
  HighlightTheme,
} from './highlight';

export { StreamingParser, createStreamingPipeline } from './streaming';
export type { StreamingOptions, StreamEvent } from './streaming';

export {
  toJson,
  fromJson,
  toMdast,
  fromMdast,
  toPandocJson,
  fromPandocJson,
} from './export';
export type {
  JsonExportOptions,
  MdastRoot,
  MdastNode,
  PandocDocument,
  PandocBlock,
} from './export';
export {
  diffMarkdown,
  formatDiff,
  applyPatch,
  diffAst,
  patchAst,
} from './diff';
export type {
  MarkdownDiff,
  DiffOptions,
  DiffChunk,
  DiffType,
  MarkdownPatch,
} from './diff';

export {
  runSpecSuite,
  runSpecSection,
  formatComplianceReport,
  getSpecSections,
} from './spec';
export type {
  SpecResult,
  SpecExample,
  SpecSectionResult,
  ComplianceReport,
} from './spec';

export {
  runBenchmark,
  compareBenchmarks,
  formatBenchmarkReport,
} from './bench';
export type {
  BenchmarkOptions,
  BenchmarkResult,
  BenchmarkSample,
  BenchmarkComparison,
} from './bench';

export { parseFrontmatter, hasFrontmatter, serializeFrontmatter } from './frontmatter';
export type { FrontmatterResult } from './frontmatter';

export { replaceEmojiShortcodes, getEmoji, isEmojiShortcode, listEmojiShortcodes, searchEmoji } from './emoji';

export { findAutolinks, isValidUrl, isValidEmail } from './autolinks';
export type { AutolinkResult } from './autolinks';

export { generateSlug, SlugTracker, renderToc } from './slugger';
export type { TocEntry } from './slugger';

export {
  resolveOptions,
  validateOptions,
  mergeOptions,
  PRESETS,
  DEFAULT_OPTIONS,
} from './options';
export type { MarkcraftOptions, OptionPreset } from './options';
