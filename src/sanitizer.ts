const SAFE_TAGS = new Set([
  'p', 'br', 'hr',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'strong', 'em', 'del', 'code', 'pre',
  'a', 'img',
  'ul', 'ol', 'li',
  'blockquote',
  'table', 'thead', 'tbody', 'tr', 'th', 'td',
  'input', 'nav',
  'sup', 'sub', 'abbr', 'mark',
]);

const SAFE_ATTRIBUTES: Record<string, Set<string>> = {
  'a': new Set(['href', 'title', 'rel', 'target']),
  'img': new Set(['src', 'alt', 'title', 'width', 'height']),
  'input': new Set(['type', 'checked', 'disabled']),
  'code': new Set(['class']),
  'pre': new Set(['class']),
  'th': new Set(['style']),
  'td': new Set(['style']),
  'ol': new Set(['start']),
  'nav': new Set(['class']),
};

const SAFE_URL_SCHEMES = new Set(['http:', 'https:', 'mailto:', 'tel:']);

export function sanitizeHtml(html: string): string {
  let sanitized = html.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
  sanitized = sanitized.replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '');
  sanitized = sanitized.replace(/\s+on\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]*)/gi, '');
  sanitized = sanitized.replace(/href\s*=\s*["']?\s*javascript:/gi, 'href="');
  sanitized = sanitized.replace(/src\s*=\s*["']?\s*javascript:/gi, 'src="');
  sanitized = sanitized.replace(/src\s*=\s*["']?\s*data:/gi, 'src="');
  return sanitized;
}

export function isSafeUrl(url: string): boolean {
  try {
    const parsed = new URL(url, 'https://placeholder.com');
    return SAFE_URL_SCHEMES.has(parsed.protocol);
  } catch {
    return !url.trim().toLowerCase().startsWith('javascript:')
      && !url.trim().toLowerCase().startsWith('data:')
      && !url.trim().toLowerCase().startsWith('vbscript:');
  }
}

export function isSafeTag(tagName: string): boolean {
  return SAFE_TAGS.has(tagName.toLowerCase());
}

export function isSafeAttribute(tagName: string, attrName: string): boolean {
  const allowed = SAFE_ATTRIBUTES[tagName.toLowerCase()];
  if (!allowed) return false;
  return allowed.has(attrName.toLowerCase());
}
