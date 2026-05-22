export interface MarkcraftOptions {
  gfm?: boolean;
  strikethrough?: boolean;
  tables?: boolean;
  taskLists?: boolean;
  autolinks?: boolean;
  headingIds?: boolean;
  sanitize?: boolean;
  frontmatter?: boolean;
  externalLinks?: boolean;
  classPrefix?: string;
  breaks?: 'gfm' | 'commonmark';
  highlight?: boolean;
  highlightTheme?: 'github' | 'dracula' | 'monokai' | 'nord' | 'solarized';
  maxHeadingDepth?: number;
  emoji?: boolean;
  slugHeadings?: boolean;
  baseUrl?: string;
  footnotes?: boolean;
}

export type OptionPreset = 'strict' | 'github' | 'blog' | 'email' | 'minimal';

export const DEFAULT_OPTIONS: Required<MarkcraftOptions> = {
  gfm: true,
  strikethrough: true,
  tables: true,
  taskLists: true,
  autolinks: false,
  headingIds: false,
  sanitize: true,
  frontmatter: false,
  externalLinks: false,
  classPrefix: 'mc',
  breaks: 'commonmark',
  highlight: false,
  highlightTheme: 'github',
  maxHeadingDepth: 6,
  emoji: false,
  slugHeadings: false,
  baseUrl: '',
  footnotes: false,
};

export const PRESETS: Record<OptionPreset, MarkcraftOptions> = {
  strict: {
    gfm: false,
    strikethrough: false,
    tables: false,
    taskLists: false,
    autolinks: false,
    headingIds: false,
    sanitize: true,
    frontmatter: false,
    externalLinks: false,
    breaks: 'commonmark',
    highlight: false,
    emoji: false,
    footnotes: false,
  },

  github: {
    gfm: true,
    strikethrough: true,
    tables: true,
    taskLists: true,
    autolinks: true,
    headingIds: true,
    sanitize: true,
    externalLinks: false,
    breaks: 'gfm',
    highlight: false,
    emoji: true,
    slugHeadings: true,
  },

  blog: {
    gfm: true,
    strikethrough: true,
    tables: true,
    taskLists: false,
    autolinks: false,
    headingIds: true,
    sanitize: true,
    frontmatter: true,
    externalLinks: true,
    breaks: 'commonmark',
    highlight: true,
    highlightTheme: 'github',
    emoji: true,
    slugHeadings: true,
    footnotes: false,
  },

  email: {
    gfm: false,
    strikethrough: false,
    tables: true,
    taskLists: false,
    autolinks: false,
    headingIds: false,
    sanitize: true,
    frontmatter: false,
    externalLinks: false,
    breaks: 'commonmark',
    highlight: false,
    emoji: false,
    slugHeadings: false,
  },

  minimal: {
    gfm: false,
    strikethrough: false,
    tables: false,
    taskLists: false,
    autolinks: false,
    headingIds: false,
    sanitize: false,
    frontmatter: false,
    externalLinks: false,
    breaks: 'commonmark',
    highlight: false,
    emoji: false,
    slugHeadings: false,
  },
};

export function resolveOptions(userOptions?: MarkcraftOptions): Required<MarkcraftOptions> {
  const opts = { ...DEFAULT_OPTIONS, ...userOptions };

  if (userOptions?.gfm === false) {
    if (userOptions.strikethrough === undefined) opts.strikethrough = false;
    if (userOptions.tables === undefined) opts.tables = false;
    if (userOptions.taskLists === undefined) opts.taskLists = false;
    if (userOptions.autolinks === undefined) opts.autolinks = false;
  }

  return opts;
}


export function resolvePreset(
  preset: OptionPreset,
  overrides?: MarkcraftOptions,
): Required<MarkcraftOptions> {
  const presetOptions = PRESETS[preset];
  return resolveOptions({ ...presetOptions, ...overrides });
}


export function mergeOptions(
  base: MarkcraftOptions,
  override: MarkcraftOptions,
): MarkcraftOptions {
  return { ...base, ...override };
}

export function validateOptions(options: MarkcraftOptions): void {
  if (options.breaks !== undefined && options.breaks !== 'gfm' && options.breaks !== 'commonmark') {
    throw new Error(`Invalid breaks option: "${options.breaks}". Must be "gfm" or "commonmark".`);
  }

  if (options.classPrefix !== undefined && !/^[a-zA-Z][a-zA-Z0-9-]*$/.test(options.classPrefix)) {
    throw new Error(`Invalid classPrefix: "${options.classPrefix}". Must start with a letter and contain only alphanumeric characters and hyphens.`);
  }

  if (options.maxHeadingDepth !== undefined) {
    if (!Number.isInteger(options.maxHeadingDepth) || options.maxHeadingDepth < 1 || options.maxHeadingDepth > 6) {
      throw new Error(`Invalid maxHeadingDepth: ${options.maxHeadingDepth}. Must be an integer from 1 to 6.`);
    }
  }

  if (options.highlightTheme !== undefined) {
    const validThemes = ['github', 'dracula', 'monokai', 'nord', 'solarized'] as const;
    if (!validThemes.includes(options.highlightTheme as typeof validThemes[number])) {
      throw new Error(`Invalid highlightTheme: "${options.highlightTheme}". Must be one of: ${validThemes.join(', ')}.`);
    }
  }

  if (options.baseUrl !== undefined && options.baseUrl !== '') {
    try {
      new URL(options.baseUrl);
    } catch {
      throw new Error(`Invalid baseUrl: "${options.baseUrl}". Must be a valid URL.`);
    }
  }
}

export function serializeOptions(options: MarkcraftOptions): Record<string, unknown> {
  return { ...options };
}


export function deserializeOptions(obj: Record<string, unknown>): MarkcraftOptions {
  const opts: MarkcraftOptions = {};
  const booleanKeys: (keyof MarkcraftOptions)[] = [
    'gfm', 'strikethrough', 'tables', 'taskLists', 'autolinks',
    'headingIds', 'sanitize', 'frontmatter', 'externalLinks',
    'highlight', 'emoji', 'slugHeadings', 'footnotes',
  ];

  for (const key of booleanKeys) {
    if (key in obj) {
      const v = obj[key];
      if (typeof v !== 'boolean') throw new Error(`Option "${key}" must be a boolean, got ${typeof v}`);
      (opts as Record<string, unknown>)[key] = v;
    }
  }

  if ('breaks' in obj) {
    const v = obj['breaks'];
    if (v !== 'gfm' && v !== 'commonmark') throw new Error(`Option "breaks" must be "gfm" or "commonmark"`);
    opts.breaks = v;
  }

  if ('classPrefix' in obj) {
    const v = obj['classPrefix'];
    if (typeof v !== 'string') throw new Error(`Option "classPrefix" must be a string`);
    opts.classPrefix = v;
  }

  if ('baseUrl' in obj) {
    const v = obj['baseUrl'];
    if (typeof v !== 'string') throw new Error(`Option "baseUrl" must be a string`);
    opts.baseUrl = v;
  }

  if ('maxHeadingDepth' in obj) {
    const v = obj['maxHeadingDepth'];
    if (typeof v !== 'number') throw new Error(`Option "maxHeadingDepth" must be a number`);
    opts.maxHeadingDepth = v;
  }

  if ('highlightTheme' in obj) {
    const v = obj['highlightTheme'] as string;
    opts.highlightTheme = v as MarkcraftOptions['highlightTheme'];
  }

  validateOptions(opts);
  return opts;
}

//Get a description of what each option does.
export function getOptionDescriptions(): Record<keyof MarkcraftOptions, string> {
  return {
    gfm: 'Enable GitHub Flavored Markdown extensions (tables, strikethrough, task lists)',
    strikethrough: 'Enable ~~strikethrough~~ syntax (requires gfm)',
    tables: 'Enable GFM table parsing (requires gfm)',
    taskLists: 'Enable task list checkboxes [ ] and [x] (requires gfm)',
    autolinks: 'Automatically link bare URLs in text',
    headingIds: 'Add id attributes to headings based on their text content',
    sanitize: 'Sanitize rendered HTML to prevent XSS attacks',
    frontmatter: 'Parse YAML frontmatter at the top of the document',
    externalLinks: 'Add target="_blank" rel="noopener noreferrer" to external links',
    classPrefix: 'CSS class prefix added by the class-prefix plugin',
    breaks: '"gfm" = single newline is <br>, "commonmark" = two spaces + newline',
    highlight: 'Apply syntax highlighting to fenced code blocks',
    highlightTheme: 'Color theme for syntax highlighting',
    maxHeadingDepth: 'Maximum heading level depth (1–6) allowed by the linter',
    emoji: 'Convert :shortcode: emoji references to Unicode characters',
    slugHeadings: 'Generate URL-safe slugs for heading anchor links',
    baseUrl: 'Base URL for resolving relative links',
    footnotes: 'Enable [^footnote] footnote syntax (experimental)',
  };
}
