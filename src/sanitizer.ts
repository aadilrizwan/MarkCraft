const DEFAULT_SAFE_TAGS = new Set([
  'p', 'br', 'hr',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'strong', 'em', 'del', 'code', 'pre',
  'a', 'img',
  'ul', 'ol', 'li',
  'blockquote',
  'table', 'thead', 'tbody', 'tr', 'th', 'td',
  'input', 'nav',
  'sup', 'sub', 'abbr', 'mark',
  'div', 'span', 'section', 'article', 'header', 'footer', 'main',
  'figure', 'figcaption', 'caption',
  'details', 'summary',
  'dl', 'dt', 'dd',
  'cite', 'q', 'samp', 'kbd', 'var', 's', 'u',
]);

const DEFAULT_SAFE_ATTRIBUTES: Record<string, Set<string>> = {
  'a': new Set(['href', 'title', 'rel', 'target', 'id', 'class']),
  'img': new Set(['src', 'alt', 'title', 'width', 'height', 'loading', 'decoding']),
  'input': new Set(['type', 'checked', 'disabled']),
  'code': new Set(['class', 'id']),
  'pre': new Set(['class', 'id']),
  'th': new Set(['style', 'align', 'colspan', 'rowspan', 'scope']),
  'td': new Set(['style', 'align', 'colspan', 'rowspan']),
  'ol': new Set(['start', 'type', 'reversed']),
  'li': new Set(['value']),
  'nav': new Set(['class', 'id']),
  'div': new Set(['class', 'id']),
  'span': new Set(['class', 'id', 'style']),
  'section': new Set(['class', 'id']),
  'article': new Set(['class', 'id']),
  'header': new Set(['class', 'id']),
  'footer': new Set(['class', 'id']),
  'table': new Set(['class', 'id', 'style']),
  'thead': new Set(['class']),
  'tbody': new Set(['class']),
  'tr': new Set(['class']),
  'figure': new Set(['class', 'id']),
  'details': new Set(['open']),
  'abbr': new Set(['title']),
  'q': new Set(['cite']),
  'blockquote': new Set(['cite', 'class']),
  'h1': new Set(['id', 'class']),
  'h2': new Set(['id', 'class']),
  'h3': new Set(['id', 'class']),
  'h4': new Set(['id', 'class']),
  'h5': new Set(['id', 'class']),
  'h6': new Set(['id', 'class']),
  'p': new Set(['class', 'id']),
};

const DEFAULT_SAFE_URL_SCHEMES = new Set(['http:', 'https:', 'mailto:', 'tel:', 'ftp:']);

// CSS property allowlist for inline styles
const SAFE_CSS_PROPERTIES = new Set([
  'text-align', 'vertical-align', 'color', 'background-color',
  'font-size', 'font-weight', 'font-style', 'font-family',
  'border', 'border-color', 'border-width', 'border-style',
  'padding', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
  'margin', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
  'width', 'height', 'max-width', 'max-height', 'min-width', 'min-height',
  'overflow', 'overflow-x', 'overflow-y',
  'display', 'float', 'clear',
  'list-style', 'list-style-type',
  'text-decoration', 'text-transform',
  'opacity', 'visibility',
  'line-height', 'letter-spacing', 'word-spacing',
]);

// CSS patterns that are always dangerous
const DANGEROUS_CSS_PATTERNS = [
  /expression\s*\(/i,
  /url\s*\(\s*['"]\s*javascript/i,
  /url\s*\(\s*['"]\s*data:/i,
  /-moz-binding/i,
  /behavior\s*:/i,
  /position\s*:\s*fixed/i,
  /position\s*:\s*absolute/i,
];

// Public Types 

export interface SanitizerConfig {
  allowTags?: Set<string> | string[];
  denyTags?: Set<string> | string[];
  allowAttributes?: Record<string, Set<string> | string[]>;
  allowUrlSchemes?: Set<string> | string[];
  stripStyles?: boolean;
  removeUnknownTags?: boolean;
  urlValidator?: (url: string, attr: string) => boolean;
  attrValidator?: (tag: string, attr: string, value: string) => boolean;
}

// Quick Sanitizer (default config)

export function sanitizeHtml(html: string): string {
  return createSanitizer({})(html);
}

export function sanitizeHtmlStrict(html: string): string {
  return createSanitizer({ removeUnknownTags: true, stripStyles: true })(html);
}

// Sanitizer Factory

export function createSanitizer(config: SanitizerConfig): (html: string) => string {
  const allowTags = mergeSets(DEFAULT_SAFE_TAGS, config.allowTags);
  const denyTags = toSet(config.denyTags);
  const allowAttrs = mergeAttrMaps(DEFAULT_SAFE_ATTRIBUTES, config.allowAttributes);
  const allowSchemes = mergeSets(DEFAULT_SAFE_URL_SCHEMES, config.allowUrlSchemes);

  return function sanitize(html: string): string {
    let result = html.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
    result = result.replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '');
    result = result.replace(/\s+on\w+\s*=\s*("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|[^\s>]*)/gi, '');
    result = result.replace(/(href|src|action)\s*=\s*"?\s*javascript:/gi, '$1=""');
    result = result.replace(/(href|src|action)\s*=\s*"?\s*data:/gi, '$1=""');
    result = result.replace(/(href|src|action)\s*=\s*"?\s*vbscript:/gi, '$1=""');

    if (config.denyTags || config.removeUnknownTags || config.urlValidator || config.attrValidator || config.stripStyles) {
      result = processTags(result, { allowTags, denyTags, allowAttrs, allowSchemes, config });
    }
    if (config.stripStyles) {
      result = result.replace(/\s+style\s*=\s*"[^"]*"/gi, '');
      result = result.replace(/\s+style\s*=\s*'[^']*'/gi, '');
    } else {
      result = result.replace(/style\s*=\s*"([^"]*)"/gi, (_, styles) =>
        `style="${filterCssStyles(styles)}"`
      );
      result = result.replace(/style\s*=\s*'([^']*)'/gi, (_, styles) =>
        `style="${filterCssStyles(styles)}"`
      );
    }

    return result;
  };
}

// Exported Helpers
export function isSafeUrl(url: string, schemes?: Set<string>): boolean {
  const allowedSchemes = schemes ?? DEFAULT_SAFE_URL_SCHEMES;
  try {
    const parsed = new URL(url, 'https://placeholder.invalid');
    return allowedSchemes.has(parsed.protocol);
  } catch {
    const trimmed = url.trim().toLowerCase();
    return !trimmed.startsWith('javascript:')
      && !trimmed.startsWith('data:')
      && !trimmed.startsWith('vbscript:');
  }
}

export function isSafeTag(tagName: string, allowTags?: Set<string>): boolean {
  return (allowTags ?? DEFAULT_SAFE_TAGS).has(tagName.toLowerCase());
}

export function isSafeAttribute(tagName: string, attrName: string, allowAttrs?: Record<string, Set<string>>): boolean {
  const allowed = (allowAttrs ?? DEFAULT_SAFE_ATTRIBUTES)[tagName.toLowerCase()];
  if (!allowed) return false;
  return allowed.has(attrName.toLowerCase());
}

export function isSafeCssValue(property: string, value: string): boolean {
  if (!SAFE_CSS_PROPERTIES.has(property.toLowerCase().trim())) return false;
  return !DANGEROUS_CSS_PATTERNS.some(p => p.test(value));
}

// Internal Helpers

interface ProcessContext {
  allowTags: Set<string>;
  denyTags: Set<string>;
  allowAttrs: Record<string, Set<string>>;
  allowSchemes: Set<string>;
  config: SanitizerConfig;
}

function processTags(html: string, ctx: ProcessContext): string {
  return html.replace(
    /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[^>]*?)?)\s*\/?>|<!(?:--[\s\S]*?--|[A-Z][^>]*)>/g,
    (match, closing: string, tagName: string, attrsStr: string) => {
      if (!tagName) return '';
      const lower = tagName.toLowerCase();
      if (ctx.denyTags.has(lower)) return '';
      if (!ctx.allowTags.has(lower)) {
        if (ctx.config.removeUnknownTags) return '';
        return match;
      }

      if (closing) return `</${lower}>`;
      const cleanAttrs = processAttributes(lower, attrsStr, ctx);
      return `<${lower}${cleanAttrs}>`;
    }
  );
}

function processAttributes(tag: string, attrsStr: string, ctx: ProcessContext): string {
  if (!attrsStr) return '';

  const result: string[] = [];
  const attrRegex = /([a-zA-Z][a-zA-Z0-9:_-]*)\s*(?:=\s*(?:"([^"]*)"|'([^']*)'|(\S+)))?/g;
  let match;

  while ((match = attrRegex.exec(attrsStr)) !== null) {
    const attrName = match[1].toLowerCase();
    const attrValue = match[2] ?? match[3] ?? match[4] ?? '';

    const allowedAttrs = ctx.allowAttrs[tag];
    if (!allowedAttrs?.has(attrName)) continue;
    if (ctx.config.attrValidator && !ctx.config.attrValidator(tag, attrName, attrValue)) continue;
    if (['href', 'src', 'action', 'cite'].includes(attrName)) {
      if (ctx.config.urlValidator) {
        if (!ctx.config.urlValidator(attrValue, attrName)) continue;
      } else if (!isSafeUrl(attrValue, ctx.allowSchemes)) {
        continue;
      }
    }

    result.push(`${attrName}="${escapeAttr(attrValue)}"`);
  }

  return result.length > 0 ? ' ' + result.join(' ') : '';
}

function filterCssStyles(styles: string): string {
  const declarations = styles.split(';').map(d => d.trim()).filter(Boolean);
  const safe: string[] = [];

  for (const decl of declarations) {
    const colonIdx = decl.indexOf(':');
    if (colonIdx === -1) continue;

    const property = decl.slice(0, colonIdx).trim().toLowerCase();
    const value = decl.slice(colonIdx + 1).trim();

    if (isSafeCssValue(property, value)) {
      safe.push(`${property}: ${value}`);
    }
  }

  return safe.join('; ');
}

function mergeSets(base: Set<string>, extra?: Set<string> | string[]): Set<string> {
  if (!extra) return base;
  const items = Array.isArray(extra) ? extra : Array.from(extra);
  return new Set([...base, ...items]);
}

function toSet(items?: Set<string> | string[]): Set<string> {
  if (!items) return new Set();
  return Array.isArray(items) ? new Set(items) : items;
}

function mergeAttrMaps(
  base: Record<string, Set<string>>,
  extra?: Record<string, Set<string> | string[]>,
): Record<string, Set<string>> {
  if (!extra) return base;
  const result = { ...base };
  for (const [tag, attrs] of Object.entries(extra)) {
    const attrSet = Array.isArray(attrs) ? new Set(attrs) : attrs;
    result[tag] = new Set([...(base[tag] ?? []), ...attrSet]);
  }
  return result;
}

function escapeAttr(value: string): string {
  return value.replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
