import {
  sanitizeHtml,
  sanitizeHtmlStrict,
  createSanitizer,
  isSafeUrl,
  isSafeTag,
  isSafeAttribute,
  isSafeCssValue,
} from '../sanitizer';

describe('sanitizeHtml', () => {
  test('strips script tags', () => {
    const input = '<p>Hello</p><script>alert("xss")</script>';
    expect(sanitizeHtml(input)).not.toContain('<script>');
    expect(sanitizeHtml(input)).not.toContain('alert');
  });

  test('strips style tags', () => {
    const input = '<p>Text</p><style>body{color:red}</style>';
    expect(sanitizeHtml(input)).not.toContain('<style>');
  });

  test('removes onclick handlers', () => {
    const input = '<button onclick="alert(1)">Click</button>';
    expect(sanitizeHtml(input)).not.toContain('onclick');
  });

  test('replaces javascript: href', () => {
    const input = '<a href="javascript:alert(1)">link</a>';
    const out = sanitizeHtml(input);
    expect(out).not.toContain('javascript:');
  });

  test('replaces data: href', () => {
    const input = '<a href="data:text/html,<h1>xss</h1>">link</a>';
    const out = sanitizeHtml(input);
    expect(out).not.toContain('data:');
  });

  test('replaces vbscript: href', () => {
    const input = '<a href="vbscript:msgbox(1)">link</a>';
    const out = sanitizeHtml(input);
    expect(out).not.toContain('vbscript:');
  });

  test('passes through safe HTML untouched', () => {
    const input = '<p>Hello <strong>world</strong>!</p>';
    const out = sanitizeHtml(input);
    expect(out).toContain('<p>');
    expect(out).toContain('<strong>');
    expect(out).toContain('world');
  });

  test('filters dangerous CSS in style attributes', () => {
    const input = '<p style="color:red;expression(alert(1))">Text</p>';
    const out = sanitizeHtml(input);
    expect(out).not.toContain('expression(');
  });

  test('preserves safe CSS in style attributes', () => {
    const input = '<td style="text-align: center">Cell</td>';
    const out = sanitizeHtml(input);
    expect(out).toContain('text-align');
  });
});

describe('sanitizeHtmlStrict', () => {
  test('strips style attributes', () => {
    const input = '<p style="color:red">Text</p>';
    const out = sanitizeHtmlStrict(input);
    expect(out).not.toContain('style=');
  });

  test('still strips script tags', () => {
    const input = '<p>Text</p><script>evil()</script>';
    const out = sanitizeHtmlStrict(input);
    expect(out).not.toContain('<script>');
  });
});

describe('createSanitizer', () => {
  test('creates a custom sanitizer function', () => {
    const sanitize = createSanitizer({});
    expect(typeof sanitize).toBe('function');
    expect(typeof sanitize('<p>hello</p>')).toBe('string');
  });

  test('custom denyTags blocks specified tag', () => {
    const sanitize = createSanitizer({ denyTags: ['img'], removeUnknownTags: true });
    const out = sanitize('<img src="x.png"><p>text</p>');
    expect(out).not.toContain('<img');
    expect(out).toContain('<p>');
  });

  test('removeUnknownTags removes unlisted elements', () => {
    const sanitize = createSanitizer({ removeUnknownTags: true });
    const out = sanitize('<blink>Text</blink>');
    expect(out).not.toContain('<blink>');
  });

  test('stripStyles removes all style attributes', () => {
    const sanitize = createSanitizer({ stripStyles: true });
    const out = sanitize('<p style="color:red">Text</p>');
    expect(out).not.toContain('style=');
  });

  test('custom allowUrlSchemes restricts hrefs', () => {
    const sanitize = createSanitizer({
      allowUrlSchemes: ['https:'],
      removeUnknownTags: false,
    });
    expect(() => sanitize('<a href="ftp://example.com">link</a>')).not.toThrow();
  });

  test('custom attrValidator is called', () => {
    let called = false;
    const sanitize = createSanitizer({
      denyTags: [],
      removeUnknownTags: true,
      attrValidator: (tag, attr, _value) => {
        called = true;
        return true; // allow all
      },
    });
    sanitize('<p class="foo">Text</p>');
    expect(called).toBe(true);
  });
});

describe('isSafeUrl', () => {
  test('allows http and https URLs', () => {
    expect(isSafeUrl('http://example.com')).toBe(true);
    expect(isSafeUrl('https://example.com')).toBe(true);
  });

  test('allows mailto and tel', () => {
    expect(isSafeUrl('mailto:user@example.com')).toBe(true);
    expect(isSafeUrl('tel:+1234567890')).toBe(true);
  });

  test('blocks javascript: scheme', () => {
    expect(isSafeUrl('javascript:alert(1)')).toBe(false);
  });

  test('blocks data: scheme', () => {
    expect(isSafeUrl('data:text/html,<h1>xss</h1>')).toBe(false);
  });

  test('blocks vbscript:', () => {
    expect(isSafeUrl('vbscript:msgbox(1)')).toBe(false);
  });

  test('allows relative URLs', () => {
    expect(isSafeUrl('/path/to/page')).toBe(true);
    expect(isSafeUrl('./relative')).toBe(true);
    expect(isSafeUrl('#anchor')).toBe(true);
  });

  test('respects custom schemes set', () => {
    const schemes = new Set(['ftp:', 'https:']);
    expect(isSafeUrl('ftp://example.com', schemes)).toBe(true);
    expect(isSafeUrl('http://example.com', schemes)).toBe(false);
  });
});

describe('isSafeTag', () => {
  test('allows common safe tags', () => {
    expect(isSafeTag('p')).toBe(true);
    expect(isSafeTag('a')).toBe(true);
    expect(isSafeTag('strong')).toBe(true);
    expect(isSafeTag('h1')).toBe(true);
    expect(isSafeTag('code')).toBe(true);
    expect(isSafeTag('pre')).toBe(true);
    expect(isSafeTag('table')).toBe(true);
  });

  test('blocks script and style', () => {
    expect(isSafeTag('script')).toBe(false);
    expect(isSafeTag('style')).toBe(false);
    expect(isSafeTag('iframe')).toBe(false);
  });

  test('is case-insensitive', () => {
    expect(isSafeTag('P')).toBe(true);
    expect(isSafeTag('STRONG')).toBe(true);
    expect(isSafeTag('SCRIPT')).toBe(false);
  });

  test('respects custom allow set', () => {
    const custom = new Set(['custom-tag']);
    expect(isSafeTag('custom-tag', custom)).toBe(true);
    expect(isSafeTag('p', custom)).toBe(false);
  });
});

describe('isSafeAttribute', () => {
  test('allows href and title on a', () => {
    expect(isSafeAttribute('a', 'href')).toBe(true);
    expect(isSafeAttribute('a', 'title')).toBe(true);
    expect(isSafeAttribute('a', 'rel')).toBe(true);
  });

  test('allows src and alt on img', () => {
    expect(isSafeAttribute('img', 'src')).toBe(true);
    expect(isSafeAttribute('img', 'alt')).toBe(true);
  });

  test('allows class on code elements', () => {
    expect(isSafeAttribute('code', 'class')).toBe(true);
  });

  test('rejects unlisted attributes', () => {
    expect(isSafeAttribute('p', 'onclick')).toBe(false);
    expect(isSafeAttribute('div', 'style')).toBe(false);
  });

  test('returns false for tag with no allowlist entry', () => {
    expect(isSafeAttribute('blink', 'href')).toBe(false);
  });

  test('respects custom allow map', () => {
    const custom = { 'my-el': new Set(['data-value']) };
    expect(isSafeAttribute('my-el', 'data-value', custom)).toBe(true);
    expect(isSafeAttribute('my-el', 'onclick', custom)).toBe(false);
  });
});

describe('isSafeCssValue', () => {
  test('allows safe CSS properties', () => {
    expect(isSafeCssValue('color', 'red')).toBe(true);
    expect(isSafeCssValue('text-align', 'center')).toBe(true);
    expect(isSafeCssValue('font-size', '16px')).toBe(true);
  });

  test('rejects unknown CSS properties', () => {
    expect(isSafeCssValue('z-index', '9999')).toBe(false);
    expect(isSafeCssValue('cursor', 'pointer')).toBe(false);
  });

  test('rejects dangerous CSS values', () => {
    expect(isSafeCssValue('color', 'expression(alert(1))')).toBe(false);
    expect(isSafeCssValue('background-color', 'url(\'javascript:evil\')')).toBe(false);
  });

  test('rejects -moz-binding', () => {
    expect(isSafeCssValue('-moz-binding', 'url(evil.xml)')).toBe(false);
  });
});
