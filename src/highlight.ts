import { Plugin } from './plugins';

//  Public Types

export type TokenKind =
  | 'keyword'
  | 'string'
  | 'number'
  | 'comment'
  | 'operator'
  | 'punctuation'
  | 'identifier'
  | 'type'
  | 'builtin'
  | 'function'
  | 'class'
  | 'constant'
  | 'decorator'
  | 'tag'
  | 'attribute'
  | 'value'
  | 'selector'
  | 'property'
  | 'plain';

export interface HighlightToken {
  kind: TokenKind;
  value: string;
  start: number;
  end: number;
}

export interface HighlightTheme {
  keyword: string;
  string: string;
  number: string;
  comment: string;
  operator: string;
  punctuation: string;
  identifier: string;
  type: string;
  builtin: string;
  function: string;
  class: string;
  constant: string;
  decorator: string;
  tag: string;
  attribute: string;
  value: string;
  selector: string;
  property: string;
  plain: string;
}

export interface HighlightOptions {
  theme?: Partial<HighlightTheme> | 'github' | 'dracula' | 'monokai' | 'nord' | 'solarized';
  wrapInPre?: boolean;
  classPrefix?: string;
  ansi?: boolean;
  tabWidth?: number;
  highlightLines?: number[];
}

export interface LanguageGrammar {
  name: string;
  aliases?: string[];
  rules: GrammarRule[];
}

export interface GrammarRule {
  name: string;
  kind: TokenKind;
  pattern: RegExp;
}

//  Built-in Themes

const THEMES: Record<string, HighlightTheme> = {
  github: {
    keyword: '#cf222e',
    string: '#0a3069',
    number: '#0550ae',
    comment: '#6e7781',
    operator: '#24292f',
    punctuation: '#24292f',
    identifier: '#24292f',
    type: '#953800',
    builtin: '#0550ae',
    function: '#8250df',
    class: '#953800',
    constant: '#0550ae',
    decorator: '#8250df',
    tag: '#116329',
    attribute: '#0550ae',
    value: '#0a3069',
    selector: '#953800',
    property: '#0550ae',
    plain: '#24292f',
  },
  dracula: {
    keyword: '#ff79c6',
    string: '#f1fa8c',
    number: '#bd93f9',
    comment: '#6272a4',
    operator: '#ff79c6',
    punctuation: '#f8f8f2',
    identifier: '#f8f8f2',
    type: '#8be9fd',
    builtin: '#8be9fd',
    function: '#50fa7b',
    class: '#8be9fd',
    constant: '#bd93f9',
    decorator: '#50fa7b',
    tag: '#ff79c6',
    attribute: '#50fa7b',
    value: '#f1fa8c',
    selector: '#50fa7b',
    property: '#8be9fd',
    plain: '#f8f8f2',
  },
  monokai: {
    keyword: '#f92672',
    string: '#e6db74',
    number: '#ae81ff',
    comment: '#75715e',
    operator: '#f92672',
    punctuation: '#f8f8f2',
    identifier: '#f8f8f2',
    type: '#66d9e8',
    builtin: '#66d9e8',
    function: '#a6e22e',
    class: '#a6e22e',
    constant: '#ae81ff',
    decorator: '#a6e22e',
    tag: '#f92672',
    attribute: '#a6e22e',
    value: '#e6db74',
    selector: '#a6e22e',
    property: '#66d9e8',
    plain: '#f8f8f2',
  },
  nord: {
    keyword: '#81a1c1',
    string: '#a3be8c',
    number: '#b48ead',
    comment: '#4c566a',
    operator: '#81a1c1',
    punctuation: '#d8dee9',
    identifier: '#d8dee9',
    type: '#8fbcbb',
    builtin: '#88c0d0',
    function: '#88c0d0',
    class: '#8fbcbb',
    constant: '#b48ead',
    decorator: '#88c0d0',
    tag: '#81a1c1',
    attribute: '#8fbcbb',
    value: '#a3be8c',
    selector: '#8fbcbb',
    property: '#88c0d0',
    plain: '#d8dee9',
  },
  solarized: {
    keyword: '#859900',
    string: '#2aa198',
    number: '#d33682',
    comment: '#93a1a1',
    operator: '#657b83',
    punctuation: '#657b83',
    identifier: '#657b83',
    type: '#268bd2',
    builtin: '#268bd2',
    function: '#268bd2',
    class: '#b58900',
    constant: '#d33682',
    decorator: '#cb4b16',
    tag: '#268bd2',
    attribute: '#657b83',
    value: '#2aa198',
    selector: '#6c71c4',
    property: '#268bd2',
    plain: '#657b83',
  },
};

//  ANSI Color Codes

const ANSI_RESET = '\x1b[0m';
const ANSI_COLORS: Record<TokenKind, string> = {
  keyword: '\x1b[35m',    // magenta
  string: '\x1b[32m',     // green
  number: '\x1b[33m',     // yellow
  comment: '\x1b[90m',    // gray
  operator: '\x1b[36m',   // cyan
  punctuation: '\x1b[0m', // reset
  identifier: '\x1b[0m',  // reset
  type: '\x1b[36m',       // cyan
  builtin: '\x1b[34m',    // blue
  function: '\x1b[34m',   // blue
  class: '\x1b[33m',      // yellow
  constant: '\x1b[35m',   // magenta
  decorator: '\x1b[35m',  // magenta
  tag: '\x1b[32m',        // green
  attribute: '\x1b[33m',  // yellow
  value: '\x1b[32m',      // green
  selector: '\x1b[35m',   // magenta
  property: '\x1b[36m',   // cyan
  plain: '\x1b[0m',       // reset
};

//  Built-in Language Grammars

const JS_TS_KEYWORDS = /\b(abstract|any|as|async|await|boolean|break|case|catch|class|const|continue|debugger|declare|default|delete|do|else|enum|export|extends|false|finally|for|from|function|get|if|implements|import|in|instanceof|interface|keyof|let|module|namespace|never|new|null|number|of|package|private|protected|public|readonly|return|set|static|string|super|switch|symbol|this|throw|true|try|type|typeof|undefined|unknown|var|void|while|with|yield)\b/;

const LANGUAGES: Record<string, LanguageGrammar> = {
  javascript: {
    name: 'javascript',
    aliases: ['js', 'jsx', 'mjs', 'cjs'],
    rules: [
      { name: 'template-string', kind: 'string', pattern: /`(?:[^`\\]|\\.|\$\{[^}]*\})*`/ },
      { name: 'string-double', kind: 'string', pattern: /"(?:[^"\\]|\\.)*"/ },
      { name: 'string-single', kind: 'string', pattern: /'(?:[^'\\]|\\.)*'/ },
      { name: 'comment-block', kind: 'comment', pattern: /\/\*[\s\S]*?\*\// },
      { name: 'comment-line', kind: 'comment', pattern: /\/\/[^\n]*/ },
      { name: 'regex', kind: 'string', pattern: /\/(?![*+?])(?:[^\r\n[/\\]|\\.|\[(?:[^\r\n\]\\]|\\.)*\])+\/[gimsuy]*/ },
      { name: 'number', kind: 'number', pattern: /\b(?:0[xX][0-9a-fA-F]+|0[oO][0-7]+|0[bB][01]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)\b/ },
      { name: 'keyword', kind: 'keyword', pattern: JS_TS_KEYWORDS },
      { name: 'function', kind: 'function', pattern: /\b([a-zA-Z_$][\w$]*)\s*(?=\()/ },
      { name: 'class-name', kind: 'class', pattern: /\b[A-Z][\w$]*\b/ },
      { name: 'operator', kind: 'operator', pattern: /[+\-*/%&|^~<>!=?:]+|\.\.\./ },
      { name: 'punctuation', kind: 'punctuation', pattern: /[{}[\]();,.]/ },
    ],
  },

  typescript: {
    name: 'typescript',
    aliases: ['ts', 'tsx'],
    rules: [
      { name: 'template-string', kind: 'string', pattern: /`(?:[^`\\]|\\.|\$\{[^}]*\})*`/ },
      { name: 'string-double', kind: 'string', pattern: /"(?:[^"\\]|\\.)*"/ },
      { name: 'string-single', kind: 'string', pattern: /'(?:[^'\\]|\\.)*'/ },
      { name: 'comment-block', kind: 'comment', pattern: /\/\*[\s\S]*?\*\// },
      { name: 'comment-line', kind: 'comment', pattern: /\/\/[^\n]*/ },
      { name: 'decorator', kind: 'decorator', pattern: /@[a-zA-Z_$][\w$]*/ },
      { name: 'number', kind: 'number', pattern: /\b(?:0[xX][0-9a-fA-F]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)\b/ },
      { name: 'type-keyword', kind: 'type', pattern: /\b(type|interface|enum|namespace|declare|abstract|readonly|keyof|typeof|infer|is|satisfies|asserts)\b/ },
      { name: 'keyword', kind: 'keyword', pattern: JS_TS_KEYWORDS },
      { name: 'type-name', kind: 'type', pattern: /\b([A-Z][\w$]*)\b(?!\s*\()/ },
      { name: 'function', kind: 'function', pattern: /\b([a-zA-Z_$][\w$]*)\s*(?=\()/ },
      { name: 'operator', kind: 'operator', pattern: /[+\-*/%&|^~<>!=?:]+|\.\.\./ },
      { name: 'punctuation', kind: 'punctuation', pattern: /[{}[\]();,.]/ },
    ],
  },

  python: {
    name: 'python',
    aliases: ['py', 'pyw', 'pyi'],
    rules: [
      { name: 'string-triple-double', kind: 'string', pattern: /"""[\s\S]*?"""/ },
      { name: 'string-triple-single', kind: 'string', pattern: /'''[\s\S]*?'''/ },
      { name: 'string-double', kind: 'string', pattern: /(?:[frbu]+)?"(?:[^"\\]|\\.)*"/ },
      { name: 'string-single', kind: 'string', pattern: /(?:[frbu]+)?'(?:[^'\\]|\\.)*'/ },
      { name: 'comment', kind: 'comment', pattern: /#[^\n]*/ },
      { name: 'decorator', kind: 'decorator', pattern: /@[a-zA-Z_][\w.]*/ },
      { name: 'number', kind: 'number', pattern: /\b(?:0[xX][0-9a-fA-F]+|0[oO][0-7]+|0[bB][01]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?j?)\b/ },
      { name: 'keyword', kind: 'keyword', pattern: /\b(and|as|assert|async|await|break|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|match|nonlocal|not|or|pass|raise|return|try|while|with|yield)\b/ },
      { name: 'builtin', kind: 'builtin', pattern: /\b(abs|all|any|bin|bool|bytearray|bytes|callable|chr|classmethod|compile|complex|delattr|dict|dir|divmod|enumerate|eval|exec|filter|float|format|frozenset|getattr|globals|hasattr|hash|help|hex|id|input|int|isinstance|issubclass|iter|len|list|locals|map|max|memoryview|min|next|object|oct|open|ord|pow|print|property|range|repr|reversed|round|set|setattr|slice|sorted|staticmethod|str|sum|super|tuple|type|vars|zip|__import__)\b/ },
      { name: 'constant', kind: 'constant', pattern: /\b(True|False|None|NotImplemented|Ellipsis|__debug__)\b/ },
      { name: 'class', kind: 'class', pattern: /\b[A-Z][a-zA-Z0-9_]*\b/ },
      { name: 'function', kind: 'function', pattern: /\b([a-zA-Z_][\w]*)\s*(?=\()/ },
      { name: 'operator', kind: 'operator', pattern: /[+\-*/%&|^~<>!=@]+|\/\/|\*\*/ },
      { name: 'punctuation', kind: 'punctuation', pattern: /[{}[\]();,.:@]/ },
    ],
  },

  json: {
    name: 'json',
    aliases: ['jsonc'],
    rules: [
      { name: 'comment-block', kind: 'comment', pattern: /\/\*[\s\S]*?\*\// },
      { name: 'comment-line', kind: 'comment', pattern: /\/\/[^\n]*/ },
      { name: 'string', kind: 'string', pattern: /"(?:[^"\\]|\\.)*"/ },
      { name: 'number', kind: 'number', pattern: /-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/ },
      { name: 'boolean', kind: 'constant', pattern: /\b(true|false|null)\b/ },
      { name: 'punctuation', kind: 'punctuation', pattern: /[{}[\],:]/ },
    ],
  },

  html: {
    name: 'html',
    aliases: ['htm', 'xml', 'svg', 'xhtml'],
    rules: [
      { name: 'comment', kind: 'comment', pattern: /<!--[\s\S]*?-->/ },
      { name: 'cdata', kind: 'comment', pattern: /<!\[CDATA\[[\s\S]*?\]\]>/ },
      { name: 'doctype', kind: 'keyword', pattern: /<!DOCTYPE[^>]*>/i },
      { name: 'tag-open', kind: 'tag', pattern: /<\/?[a-zA-Z][\w:-]*/ },
      { name: 'attr-value', kind: 'value', pattern: /=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/ },
      { name: 'attr-name', kind: 'attribute', pattern: /\s+[a-zA-Z_:][\w:.-]*(?==)/ },
      { name: 'tag-close', kind: 'punctuation', pattern: /\/?>/ },
      { name: 'entity', kind: 'constant', pattern: /&(?:[a-zA-Z]+|#\d+|#x[0-9a-fA-F]+);/ },
    ],
  },

  css: {
    name: 'css',
    aliases: ['scss', 'sass', 'less'],
    rules: [
      { name: 'comment', kind: 'comment', pattern: /\/\*[\s\S]*?\*\// },
      { name: 'at-rule', kind: 'keyword', pattern: /@[a-zA-Z-]+/ },
      { name: 'selector', kind: 'selector', pattern: /(?:^|[\n\r])\s*(?:[.#]?[\w-]+(?:\s*[+~>]\s*)?)+\s*(?=\{)/ },
      { name: 'variable', kind: 'constant', pattern: /--[\w-]+/ },
      { name: 'property', kind: 'property', pattern: /[\w-]+\s*(?=:)/ },
      { name: 'string', kind: 'string', pattern: /"[^"]*"|'[^']*'/ },
      { name: 'color', kind: 'number', pattern: /#[0-9a-fA-F]{3,8}\b/ },
      { name: 'number', kind: 'number', pattern: /-?\d+(?:\.\d+)?(?:px|em|rem|vh|vw|%|s|ms|deg|rad|turn|fr)?/ },
      { name: 'important', kind: 'keyword', pattern: /!important/ },
      { name: 'punctuation', kind: 'punctuation', pattern: /[{}();,:]/ },
    ],
  },

  rust: {
    name: 'rust',
    aliases: ['rs'],
    rules: [
      { name: 'string', kind: 'string', pattern: /r#+"[^"]*"+#+|"(?:[^"\\]|\\.)*"/ },
      { name: 'char', kind: 'string', pattern: /'(?:[^'\\]|\\.)'/ },
      { name: 'comment-block', kind: 'comment', pattern: /\/\*[\s\S]*?\*\// },
      { name: 'comment-doc', kind: 'comment', pattern: /\/\/[/!][^\n]*/ },
      { name: 'comment-line', kind: 'comment', pattern: /\/\/[^\n]*/ },
      { name: 'macro', kind: 'decorator', pattern: /\b[a-z_][a-z0-9_]*!/ },
      { name: 'lifetime', kind: 'type', pattern: /'[a-zA-Z_][a-zA-Z0-9_]*\b/ },
      { name: 'number', kind: 'number', pattern: /\b(?:0[xX][0-9a-fA-F_]+|0[oO][0-7_]+|0[bB][01_]+|\d[\d_]*(?:\.[\d_]+)?(?:[eE][+-]?[\d_]+)?)(?:_?(?:u8|u16|u32|u64|u128|usize|i8|i16|i32|i64|i128|isize|f32|f64))?\b/ },
      { name: 'keyword', kind: 'keyword', pattern: /\b(abstract|as|async|await|become|box|break|const|continue|crate|do|dyn|else|enum|extern|false|final|fn|for|if|impl|in|let|loop|macro|match|mod|move|mut|override|priv|pub|ref|return|self|Self|static|struct|super|trait|true|try|type|typeof|union|unsafe|unsized|use|virtual|where|while|yield)\b/ },
      { name: 'type', kind: 'type', pattern: /\b(bool|char|f32|f64|i8|i16|i32|i64|i128|isize|str|u8|u16|u32|u64|u128|usize|String|Vec|Box|Option|Result|HashMap|HashSet|BTreeMap|BTreeSet|Rc|Arc|Cell|RefCell|Mutex|RwLock)\b/ },
      { name: 'attribute', kind: 'decorator', pattern: /#!?\[[^\]]*\]/ },
      { name: 'function', kind: 'function', pattern: /\b([a-z_][a-z0-9_]*)\s*(?=\()/ },
      { name: 'class', kind: 'class', pattern: /\b[A-Z][a-zA-Z0-9_]*\b/ },
      { name: 'operator', kind: 'operator', pattern: /[+\-*/%&|^~<>!=?:]+|->|=>|\.\.\.?/ },
      { name: 'punctuation', kind: 'punctuation', pattern: /[{}[\]();,.]/ },
    ],
  },

  go: {
    name: 'go',
    aliases: ['golang'],
    rules: [
      { name: 'string-raw', kind: 'string', pattern: /`[^`]*`/ },
      { name: 'string', kind: 'string', pattern: /"(?:[^"\\]|\\.)*"/ },
      { name: 'char', kind: 'string', pattern: /'(?:[^'\\]|\\.)*'/ },
      { name: 'comment-block', kind: 'comment', pattern: /\/\*[\s\S]*?\*\// },
      { name: 'comment-line', kind: 'comment', pattern: /\/\/[^\n]*/ },
      { name: 'number', kind: 'number', pattern: /\b(?:0[xX][0-9a-fA-F]+|0[oO][0-7]+|0[bB][01]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?i?)\b/ },
      { name: 'keyword', kind: 'keyword', pattern: /\b(break|case|chan|const|continue|default|defer|else|fallthrough|for|func|go|goto|if|import|interface|map|package|range|return|select|struct|switch|type|var)\b/ },
      { name: 'builtin', kind: 'builtin', pattern: /\b(append|cap|close|complex|copy|delete|imag|len|make|new|panic|print|println|real|recover)\b/ },
      { name: 'type', kind: 'type', pattern: /\b(bool|byte|complex64|complex128|error|float32|float64|int|int8|int16|int32|int64|rune|string|uint|uint8|uint16|uint32|uint64|uintptr|any|comparable)\b/ },
      { name: 'constant', kind: 'constant', pattern: /\b(true|false|nil|iota)\b/ },
      { name: 'function', kind: 'function', pattern: /\b([a-zA-Z_][\w]*)\s*(?=\()/ },
      { name: 'class', kind: 'class', pattern: /\b[A-Z][\w]*\b/ },
      { name: 'operator', kind: 'operator', pattern: /[+\-*/%&|^~<>!=:]+|<-|\.\.\.|:=/ },
      { name: 'punctuation', kind: 'punctuation', pattern: /[{}[\]();,.]/ },
    ],
  },

  bash: {
    name: 'bash',
    aliases: ['sh', 'zsh', 'fish', 'shell'],
    rules: [
      { name: 'comment', kind: 'comment', pattern: /#[^\n]*/ },
      { name: 'string-double', kind: 'string', pattern: /"(?:[^"\\$]|\\.|\$(?:[^(]|\([^)]*\)))*"/ },
      { name: 'string-single', kind: 'string', pattern: /'[^']*'/ },
      { name: 'heredoc', kind: 'string', pattern: /<<[-~]?'?([A-Z_]+)'?[\s\S]*?\n\1/ },
      { name: 'variable', kind: 'constant', pattern: /\$(?:\w+|\{[^}]+\}|\([^)]*\))/ },
      { name: 'number', kind: 'number', pattern: /\b\d+\b/ },
      { name: 'keyword', kind: 'keyword', pattern: /\b(if|then|else|elif|fi|for|while|do|done|case|esac|function|return|exit|break|continue|in|until|select|time|coproc|local|readonly|export|declare|typeset|unset|set|shift|getopts|trap|wait|source|\.)\b/ },
      { name: 'builtin', kind: 'builtin', pattern: /\b(echo|printf|read|test|true|false|cd|pwd|ls|cat|grep|sed|awk|find|mkdir|rm|mv|cp|chmod|chown|touch|curl|wget|tar|gzip|zip|ssh|scp|git|npm|yarn|node|python|pip|cargo|go|make|cmake|docker|kubectl)\b/ },
      { name: 'operator', kind: 'operator', pattern: /[|&;!<>]+|&&|\|\||>>|<<|\[\[|\]\]/ },
      { name: 'punctuation', kind: 'punctuation', pattern: /[{}[\]();,]/ },
    ],
  },

  markdown: {
    name: 'markdown',
    aliases: ['md', 'mkd'],
    rules: [
      { name: 'heading', kind: 'keyword', pattern: /^#{1,6}\s+.*$/m },
      { name: 'code-block', kind: 'string', pattern: /```[\s\S]*?```/ },
      { name: 'inline-code', kind: 'string', pattern: /`[^`]+`/ },
      { name: 'bold', kind: 'constant', pattern: /\*\*[^*]+\*\*|__[^_]+__/ },
      { name: 'italic', kind: 'type', pattern: /\*[^*]+\*|_[^_]+_/ },
      { name: 'link', kind: 'function', pattern: /\[[^\]]*\]\([^)]*\)/ },
      { name: 'image', kind: 'function', pattern: /!\[[^\]]*\]\([^)]*\)/ },
      { name: 'blockquote', kind: 'comment', pattern: /^>\s.*$/m },
      { name: 'hr', kind: 'operator', pattern: /^(?:---|\*\*\*|___)\s*$/m },
    ],
  },
};

// Add aliases to grammar registry
const GRAMMAR_REGISTRY: Map<string, LanguageGrammar> = new Map();
for (const [, grammar] of Object.entries(LANGUAGES)) {
  GRAMMAR_REGISTRY.set(grammar.name, grammar);
  for (const alias of grammar.aliases ?? []) {
    GRAMMAR_REGISTRY.set(alias, grammar);
  }
}

//  Public Functions

export function tokenizeCode(code: string, language: string): HighlightToken[] {
  const grammar = GRAMMAR_REGISTRY.get(language.toLowerCase());
  if (!grammar) {
    return [{ kind: 'plain', value: code, start: 0, end: code.length }];
  }

  const tokens: HighlightToken[] = [];
  let pos = 0;

  while (pos < code.length) {
    let matched = false;

    for (const rule of grammar.rules) {
      // Reset regex lastIndex and anchor to current position
      const sticky = new RegExp(rule.pattern.source, 'y' + rule.pattern.flags.replace(/[gy]/g, ''));
      sticky.lastIndex = 0;

      const slice = code.slice(pos);
      const match = sticky.exec(slice);

      if (match && match.index === 0) {
        const value = match[0];
        if (value.length === 0) continue;

        tokens.push({
          kind: rule.kind,
          value,
          start: pos,
          end: pos + value.length,
        });

        pos += value.length;
        matched = true;
        break;
      }
    }

    if (!matched) {
      // Consume one character as plain
      const lastToken = tokens[tokens.length - 1];
      if (lastToken && lastToken.kind === 'plain') {
        lastToken.value += code[pos];
        lastToken.end = pos + 1;
      } else {
        tokens.push({ kind: 'plain', value: code[pos], start: pos, end: pos + 1 });
      }
      pos++;
    }
  }

  return tokens;
}

//Render an array of HighlightTokens to HTML or ANSI string.

export function renderHighlighted(
  tokens: HighlightToken[],
  options?: HighlightOptions,
): string {
  const opts = options ?? {};
  const prefix = opts.classPrefix ?? 'hljs';

  if (opts.ansi) {
    return tokens.map(tok => {
      const color = ANSI_COLORS[tok.kind] ?? ANSI_RESET;
      return `${color}${tok.value}${ANSI_RESET}`;
    }).join('');
  }

  // HTML rendering
  const lines = buildHighlightedLines(tokens, opts);
  const rendered = lines.map((lineTokens, lineIdx) => {
    const lineNum = lineIdx + 1;
    const isHighlighted = opts.highlightLines?.includes(lineNum);
    const lineContent = lineTokens.map(tok => {
      if (tok.kind === 'plain') return escapeHtml(tok.value);
      return `<span class="${prefix}-${tok.kind}">${escapeHtml(tok.value)}</span>`;
    }).join('');

    if (isHighlighted) {
      return `<mark class="${prefix}-line-highlight">${lineContent}</mark>`;
    }
    return lineContent;
  }).join('\n');

  if (opts.wrapInPre ?? false) {
    return `<pre><code class="${prefix}">${rendered}</code></pre>`;
  }
  return rendered;
}

export function highlight(
  code: string,
  language: string,
  options?: HighlightOptions,
): string {
  const tokens = tokenizeCode(code, language);
  return renderHighlighted(tokens, options);
}

export function createHighlightPlugin(options?: HighlightOptions): Plugin {
  return {
    name: 'syntax-highlight',
    description: 'Applies syntax highlighting to fenced code blocks',
    priority: 40,
    hooks: {
      postprocess: (html: string) => {
        return html.replace(
          /<pre><code class="language-([^"]+)">([\s\S]*?)<\/code><\/pre>/g,
          (_, lang: string, code: string) => {
            const rawCode = unescapeHtml(code);
            const highlighted = highlight(rawCode, lang, options);
            const prefix = options?.classPrefix ?? 'hljs';
            return `<pre><code class="language-${lang} ${prefix}">${highlighted}</code></pre>`;
          }
        );
      },
    },
  };
}


export function getSupportedLanguages(): string[] {
  return Array.from(GRAMMAR_REGISTRY.keys()).sort();
}


export function registerLanguage(name: string, grammar: LanguageGrammar): void {
  const g = { ...grammar, name };
  GRAMMAR_REGISTRY.set(name, g);
  for (const alias of grammar.aliases ?? []) {
    GRAMMAR_REGISTRY.set(alias, g);
  }
}


export function getTheme(name: string): HighlightTheme | undefined {
  return THEMES[name];
}

// Internal Helpers

function buildHighlightedLines(
  tokens: HighlightToken[],
  _opts: HighlightOptions,
): HighlightToken[][] {
  const lines: HighlightToken[][] = [[]];

  for (const token of tokens) {
    const parts = token.value.split('\n');

    for (let i = 0; i < parts.length; i++) {
      if (i > 0) lines.push([]);
      const part = parts[i];
      if (part.length > 0) {
        lines[lines.length - 1].push({ ...token, value: part });
      }
    }
  }

  return lines;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function unescapeHtml(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}
