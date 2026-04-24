#!/usr/bin/env node

import * as fs from 'fs';
import * as path from 'path';
import { parse } from './parser';

interface CliOptions {
  inputFile: string | null;
  outputFile: string | null;
  showHelp: boolean;
  showVersion: boolean;
  wrapHtml: boolean;
}

function parseArgs(args: string[]): CliOptions {
  const options: CliOptions = {
    inputFile: null,
    outputFile: null,
    showHelp: false,
    showVersion: false,
    wrapHtml: false,
  };

  let i = 0;
  while (i < args.length) {
    const arg = args[i];

    switch (arg) {
      case '-h':
      case '--help':
        options.showHelp = true;
        break;
      case '-v':
      case '--version':
        options.showVersion = true;
        break;
      case '-o':
      case '--output':
        i++;
        if (i < args.length) {
          options.outputFile = args[i];
        } else {
          console.error('Error: --output requires a filename');
          process.exit(1);
        }
        break;
      case '--wrap':
        options.wrapHtml = true;
        break;
      default:
        if (arg.startsWith('-')) {
          console.error(`Error: Unknown option "${arg}"`);
          process.exit(1);
        }
        options.inputFile = arg;
        break;
    }
    i++;
  }

  return options;
}

function showHelp(): void {
  console.log(`
markcraft - Markdown to HTML converter

USAGE:
  markcraft [OPTIONS] [FILE]

ARGUMENTS:
  FILE                    Input Markdown file (reads from stdin if omitted)

OPTIONS:
  -o, --output <FILE>     Write output to a file instead of stdout
  --wrap                  Wrap output in a full HTML document
  -h, --help              Show this help message
  -v, --version           Show version number

EXAMPLES:
  markcraft README.md
  markcraft README.md -o output.html
  markcraft --wrap README.md -o page.html
  cat README.md | markcraft
  echo "# Hello" | markcraft
`);
}

function showVersion(): void {
  const packageJson = JSON.parse(
    fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf-8')
  );
  console.log(`markcraft v${packageJson.version}`);
}

function wrapInHtmlDocument(body: string, title: string = 'Markcraft Output'): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif;
      line-height: 1.6;
      max-width: 800px;
      margin: 0 auto;
      padding: 2rem;
      color: #24292e;
    }
    pre {
      background: #f6f8fa;
      padding: 1rem;
      border-radius: 6px;
      overflow-x: auto;
    }
    code {
      background: #f6f8fa;
      padding: 0.2em 0.4em;
      border-radius: 3px;
      font-size: 85%;
    }
    pre code {
      background: none;
      padding: 0;
    }
    blockquote {
      border-left: 4px solid #dfe2e5;
      margin: 0;
      padding: 0 1em;
      color: #6a737d;
    }
    table {
      border-collapse: collapse;
      width: 100%;
    }
    th, td {
      border: 1px solid #dfe2e5;
      padding: 6px 13px;
    }
    th {
      background: #f6f8fa;
      font-weight: 600;
    }
    img {
      max-width: 100%;
    }
    hr {
      border: none;
      border-top: 1px solid #e1e4e8;
      margin: 2rem 0;
    }
  </style>
</head>
<body>
${body}
</body>
</html>`;
}

function readStdin(): Promise<string> {
  return new Promise((resolve, reject) => {
    let data = '';
    process.stdin.setEncoding('utf-8');
    process.stdin.on('data', (chunk) => { data += chunk; });
    process.stdin.on('end', () => resolve(data));
    process.stdin.on('error', reject);
  });
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const options = parseArgs(args);

  if (options.showHelp) {
    showHelp();
    process.exit(0);
  }

  if (options.showVersion) {
    showVersion();
    process.exit(0);
  }

  let markdown: string;

  if (options.inputFile) {
    const filePath = path.resolve(options.inputFile);
    if (!fs.existsSync(filePath)) {
      console.error(`Error: File not found: ${filePath}`);
      process.exit(1);
    }
    markdown = fs.readFileSync(filePath, 'utf-8');
  } else if (!process.stdin.isTTY) {
    markdown = await readStdin();
  } else {
    showHelp();
    process.exit(1);
    return;
  }

  let html = parse(markdown);

  if (options.wrapHtml) {
    const title = options.inputFile
      ? path.basename(options.inputFile, path.extname(options.inputFile))
      : 'Markcraft Output';
    html = wrapInHtmlDocument(html, title);
  }

  if (options.outputFile) {
    const outputPath = path.resolve(options.outputFile);
    fs.writeFileSync(outputPath, html, 'utf-8');
    console.log(`Written to ${outputPath}`);
  } else {
    process.stdout.write(html + '\n');
  }
}

main().catch((error) => {
  console.error('Error:', error.message);
  process.exit(1);
});
