'use client';

import { useState, useCallback } from 'react';

const DEFAULT_MARKDOWN = `# Welcome to Markcraft

A **lightweight** Markdown parser for TypeScript.

## Features

- Zero dependencies
- Plugin system
- Full AST access
- Multiple output formats

## Code Example

\`\`\`typescript
import { parse } from 'markcraft';

const html = parse('# Hello **World**');
console.log(html);
\`\`\`

## Links

Visit [Markcraft Docs](/docs) for the full documentation.

> **Note:** This playground uses the Markcraft parser running in your browser.

---

| Feature | Status |
| --- | --- |
| Headings | ✅ |
| Emphasis | ✅ |
| Code Blocks | ✅ |
| Tables | ✅ |
| Links | ✅ |

That's ~~all~~ *just the beginning*!
`;


function simpleMarkdownToHtml(md: string): string {
  let html = md;

  html = html.replace(/```(\w*)\n([\s\S]*?)```/g, (_, lang, code) => {
    const langClass = lang ? ` class="language-${lang}"` : '';
    const escaped = code.replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return `<pre><code${langClass}>${escaped}</code></pre>`;
  });

  // Process line by line for block elements
  const lines = html.split('\n');
  const result: string[] = [];
  let inParagraph = false;
  let inList = false;
  let inTable = false;
  let tableAlignment: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];

    if (line.includes('<pre>') || line.includes('</pre>')) {
      if (inParagraph) { result.push('</p>'); inParagraph = false; }
      result.push(line);
      continue;
    }

    // Headings
    const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      if (inParagraph) { result.push('</p>'); inParagraph = false; }
      if (inList) { result.push('</ul>'); inList = false; }
      const level = headingMatch[1].length;
      const content = processInline(headingMatch[2]);
      result.push(`<h${level}>${content}</h${level}>`);
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})\s*$/.test(line.trim())) {
      if (inParagraph) { result.push('</p>'); inParagraph = false; }
      if (inList) { result.push('</ul>'); inList = false; }
      result.push('<hr>');
      continue;
    }

    // Table detection
    if (line.trim().startsWith('|') && line.trim().endsWith('|')) {
      if (inParagraph) { result.push('</p>'); inParagraph = false; }

      if (!inTable && i + 1 < lines.length && /^\|[\s:-]+\|/.test(lines[i + 1].trim())) {
        inTable = true;
        // Parse alignment
        const alignRow = lines[i + 1].trim();
        tableAlignment = alignRow.split('|').filter(c => c.trim()).map(cell => {
          const t = cell.trim();
          if (t.startsWith(':') && t.endsWith(':')) return 'center';
          if (t.endsWith(':')) return 'right';
          if (t.startsWith(':')) return 'left';
          return '';
        });

        result.push('<table>');
        result.push('<thead><tr>');
        const cells = line.split('|').filter(c => c.trim() !== '');
        cells.forEach((cell, idx) => {
          const align = tableAlignment[idx] ? ` style="text-align: ${tableAlignment[idx]}"` : '';
          result.push(`<th${align}>${processInline(cell.trim())}</th>`);
        });
        result.push('</tr></thead><tbody>');
        i++;
        continue;
      }

      if (inTable) {
        result.push('<tr>');
        const cells = line.split('|').filter(c => c.trim() !== '');
        cells.forEach((cell, idx) => {
          const align = tableAlignment[idx] ? ` style="text-align: ${tableAlignment[idx]}"` : '';
          result.push(`<td${align}>${processInline(cell.trim())}</td>`);
        });
        result.push('</tr>');
        continue;
      }
    } else if (inTable) {
      result.push('</tbody></table>');
      inTable = false;
    }

    // Unordered list
    if (/^[-*+]\s+/.test(line)) {
      if (inParagraph) { result.push('</p>'); inParagraph = false; }
      if (!inList) { result.push('<ul>'); inList = true; }
      result.push(`<li>${processInline(line.replace(/^[-*+]\s+/, ''))}</li>`);
      continue;
    } else if (inList) {
      result.push('</ul>');
      inList = false;
    }

    // Blockquote
    if (line.startsWith('>')) {
      if (inParagraph) { result.push('</p>'); inParagraph = false; }
      const content = processInline(line.replace(/^>\s?/, ''));
      result.push(`<blockquote><p>${content}</p></blockquote>`);
      continue;
    }

    // Blank line
    if (line.trim() === '') {
      if (inParagraph) { result.push('</p>'); inParagraph = false; }
      continue;
    }

    // Paragraph
    if (!inParagraph) {
      result.push('<p>');
      inParagraph = true;
    }
    result.push(processInline(line));
  }

  if (inParagraph) result.push('</p>');
  if (inList) result.push('</ul>');
  if (inTable) result.push('</tbody></table>');

  return result.join('\n');
}

function processInline(text: string): string {
  let result = text;
  // Inline code
  result = result.replace(/`([^`]+)`/g, '<code>$1</code>');
  // Bold
  result = result.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  // Italic
  result = result.replace(/\*(.+?)\*/g, '<em>$1</em>');
  // Strikethrough
  result = result.replace(/~~(.+?)~~/g, '<del>$1</del>');
  // Images
  result = result.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1">');
  // Links
  result = result.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
  return result;
}

export default function PlaygroundPage() {
  const [markdown, setMarkdown] = useState(DEFAULT_MARKDOWN);

  const htmlOutput = useCallback(() => {
    try {
      return simpleMarkdownToHtml(markdown);
    } catch (e) {
      return '<p style="color: #f87171;">Error parsing Markdown</p>';
    }
  }, [markdown]);

  return (
    <div className="playground">
      <div className="playground-header">
        <h2 style={{ fontSize: '1.1rem', fontWeight: 600 }}>⚡ Live Playground</h2>
        <p style={{ color: 'var(--text-tertiary)', fontSize: '0.85rem' }}>
          Edit Markdown on the left — see HTML preview on the right
        </p>
      </div>
      <div className="playground-panels">
        <div className="playground-panel">
          <div className="playground-panel-header">📝 Markdown Input</div>
          <textarea
            className="playground-editor"
            value={markdown}
            onChange={(e) => setMarkdown(e.target.value)}
            spellCheck={false}
          />
        </div>
        <div className="playground-panel">
          <div className="playground-panel-header">🌐 HTML Preview</div>
          <div
            className="playground-preview"
            dangerouslySetInnerHTML={{ __html: htmlOutput() }}
          />
        </div>
      </div>
    </div>
  );
}
