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
  /** 'gfm' = newline is <br>, 'commonmark' = two spaces + newline is <br> */
  breaks?: 'gfm' | 'commonmark';
}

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
};

// Merges user options into defaults. When gfm=false, auto-disables
// strikethrough/tables/taskLists unless explicitly overridden.
export function resolveOptions(userOptions?: MarkcraftOptions): Required<MarkcraftOptions> {
  const opts = { ...DEFAULT_OPTIONS, ...userOptions };

  if (userOptions?.gfm === false) {
    if (userOptions.strikethrough === undefined) opts.strikethrough = false;
    if (userOptions.tables === undefined) opts.tables = false;
    if (userOptions.taskLists === undefined) opts.taskLists = false;
  }

  return opts;
}

export function validateOptions(options: MarkcraftOptions): void {
  if (options.breaks !== undefined && options.breaks !== 'gfm' && options.breaks !== 'commonmark') {
    throw new Error(`Invalid breaks option: "${options.breaks}". Must be "gfm" or "commonmark".`);
  }

  if (options.classPrefix !== undefined && !/^[a-zA-Z][a-zA-Z0-9-]*$/.test(options.classPrefix)) {
    throw new Error(`Invalid classPrefix: "${options.classPrefix}". Must start with a letter and contain only alphanumeric characters and hyphens.`);
  }
}
