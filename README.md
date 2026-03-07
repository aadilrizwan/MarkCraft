# Markcraft

A lightweight, zero-dependency Markdown-to-HTML parser written in TypeScript.

Markcraft converts Markdown text into clean HTML with support for CommonMark-style syntax including headings, emphasis, links, code blocks, lists, tables, and more.

## Features

- **Block-level parsing**: Headings, paragraphs, code blocks, blockquotes, lists, horizontal rules, tables
- **Inline parsing**: Bold, italic, strikethrough, inline code, links, images, escape sequences
- **Zero runtime dependencies**: Only TypeScript and Jest for development
- **CLI tool**: Parse Markdown files from the command line
- **Programmatic API**: Import and use in your own TypeScript/JavaScript projects

## Installation

```bash
npm install markcraft
```

## Usage

### Programmatic API

```typescript
import { parse } from 'markcraft';

const html = parse('# Hello **World**');
console.log(html);
// Output: <h1>Hello <strong>World</strong></h1>
```

### CLI

```bash
# Parse a file
markcraft README.md

# Pipe from stdin
echo "# Hello" | markcraft
```

## Supported Syntax

| Element | Markdown | HTML |
|---------|----------|------|
| Heading | `# H1` through `###### H6` | `<h1>` - `<h6>` |
| Bold | `**text**` | `<strong>` |
| Italic | `*text*` | `<em>` |
| Strikethrough | `~~text~~` | `<del>` |
| Inline Code | `` `code` `` | `<code>` |
| Code Block | ```` ``` ```` | `<pre><code>` |
| Link | `[text](url)` | `<a>` |
| Image | `![alt](url)` | `<img>` |
| Blockquote | `> text` | `<blockquote>` |
| Unordered List | `- item` | `<ul><li>` |
| Ordered List | `1. item` | `<ol><li>` |
| Horizontal Rule | `---` | `<hr>` |
| Table | `\| a \| b \|` | `<table>` |

## Development

```bash
# Install dependencies
npm install

# Run tests
npm test

# Build
npm run build

# Watch mode
npm run dev
```

## Architecture

Markcraft uses a three-stage pipeline:

1. **Tokenizer** (`src/tokenizer.ts`): Splits raw Markdown into block-level tokens
2. **Inline Parser** (`src/inline-parser.ts`): Processes inline formatting within blocks
3. **Renderer** (`src/renderer.ts`): Converts the AST into HTML strings

```
Input String → Tokenizer → Parser (AST) → Renderer → HTML String
```

## License

MIT
