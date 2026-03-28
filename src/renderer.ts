import {
  AstNode,
  BlockNode,
  InlineNode,
  NodeType,
  DocumentNode,
  HeadingNode,
  ParagraphNode,
  BlockquoteNode,
  CodeBlockNode,
  HorizontalRuleNode,
  ListNode,
  ListItemNode,
  TableNode,
  TableCellNode,
  TextNode,
  EmphasisNode,
  StrongNode,
  StrikethroughNode,
  InlineCodeNode,
  LinkNode,
  ImageNode,
  LineBreakNode,
  TaskItemNode,
  TableAlignment,
} from './types';
import { escapeHtml } from './utils';

export function renderToHtml(document: DocumentNode): string {
  return renderBlocks(document.children);
}

function renderBlocks(blocks: BlockNode[]): string {
  return blocks.map(renderBlock).join('\n');
}

function renderBlock(node: BlockNode): string {
  switch (node.type) {
    case NodeType.Heading:
      return renderHeading(node);
    case NodeType.Paragraph:
      return renderParagraph(node);
    case NodeType.Blockquote:
      return renderBlockquote(node);
    case NodeType.CodeBlock:
      return renderCodeBlock(node);
    case NodeType.HorizontalRule:
      return renderHorizontalRule();
    case NodeType.List:
      return renderList(node);
    case NodeType.Table:
      return renderTable(node);
    default:
      return '';
  }
}

function renderHeading(node: HeadingNode): string {
  const content = renderInlines(node.children);
  return `<h${node.level}>${content}</h${node.level}>`;
}

function renderParagraph(node: ParagraphNode): string {
  const content = renderInlines(node.children);
  return `<p>${content}</p>`;
}

function renderBlockquote(node: BlockquoteNode): string {
  const content = renderBlocks(node.children);
  return `<blockquote>\n${content}\n</blockquote>`;
}

function renderCodeBlock(node: CodeBlockNode): string {
  const escaped = escapeHtml(node.value);
  if (node.language) {
    return `<pre><code class="language-${escapeHtml(node.language)}">${escaped}</code></pre>`;
  }
  return `<pre><code>${escaped}</code></pre>`;
}

function renderHorizontalRule(): string {
  return '<hr>';
}

function renderList(node: ListNode): string {
  const items = node.children.map(renderListItem).join('\n');
  if (node.ordered) {
    const startAttr = node.start !== 1 ? ` start="${node.start}"` : '';
    return `<ol${startAttr}>\n${items}\n</ol>`;
  }
  return `<ul>\n${items}\n</ul>`;
}

function renderListItem(node: ListItemNode | TaskItemNode): string {
  if (node.type === NodeType.TaskItem) {
    const checkbox = node.checked
      ? '<input type="checkbox" checked disabled> '
      : '<input type="checkbox" disabled> ';
    const content = renderInlines(node.children as InlineNode[]);
    return `<li>${checkbox}${content}</li>`;
  }

  const parts = node.children.map((child) => {
    if (isBlockNode(child)) {
      return renderBlock(child as BlockNode);
    }
    return renderInline(child as InlineNode);
  });

  return `<li>${parts.join('')}</li>`;
}

function renderTable(node: TableNode): string {
  const headerCells = node.headers
    .map((cell) => {
      const align = formatAlignment(cell.alignment);
      const content = renderInlines(cell.children);
      return `<th${align}>${content}</th>`;
    })
    .join('');

  const thead = `<thead>\n<tr>${headerCells}</tr>\n</thead>`;

  let tbody = '';
  if (node.rows.length > 0) {
    const bodyRows = node.rows
      .map((row) => {
        const cells = row.children
          .map((cell) => {
            const align = formatAlignment(cell.alignment);
            const content = renderInlines(cell.children);
            return `<td${align}>${content}</td>`;
          })
          .join('');
        return `<tr>${cells}</tr>`;
      })
      .join('\n');
    tbody = `\n<tbody>\n${bodyRows}\n</tbody>`;
  }

  return `<table>\n${thead}${tbody}\n</table>`;
}

function formatAlignment(alignment: TableAlignment): string {
  if (alignment === 'none') return '';
  return ` style="text-align: ${alignment}"`;
}

function renderInlines(nodes: InlineNode[]): string {
  return nodes.map(renderInline).join('');
}

function renderInline(node: InlineNode): string {
  switch (node.type) {
    case NodeType.Text:
      return escapeHtml((node as TextNode).value);
    case NodeType.Emphasis:
      return `<em>${renderInlines((node as EmphasisNode).children)}</em>`;
    case NodeType.Strong:
      return `<strong>${renderInlines((node as StrongNode).children)}</strong>`;
    case NodeType.Strikethrough:
      return `<del>${renderInlines((node as StrikethroughNode).children)}</del>`;
    case NodeType.InlineCode:
      return `<code>${escapeHtml((node as InlineCodeNode).value)}</code>`;
    case NodeType.Link:
      return renderLink(node as LinkNode);
    case NodeType.Image:
      return renderImage(node as ImageNode);
    case NodeType.LineBreak:
      return '<br>';
    default:
      return '';
  }
}

function renderLink(node: LinkNode): string {
  const href = escapeHtml(node.url);
  const titleAttr = node.title ? ` title="${escapeHtml(node.title)}"` : '';
  const content = renderInlines(node.children);
  return `<a href="${href}"${titleAttr}>${content}</a>`;
}

function renderImage(node: ImageNode): string {
  const src = escapeHtml(node.url);
  const alt = escapeHtml(node.alt);
  const titleAttr = node.title ? ` title="${escapeHtml(node.title)}"` : '';
  return `<img src="${src}" alt="${alt}"${titleAttr}>`;
}

function isBlockNode(node: any): boolean {
  return [
    NodeType.Heading,
    NodeType.Paragraph,
    NodeType.Blockquote,
    NodeType.CodeBlock,
    NodeType.HorizontalRule,
    NodeType.List,
    NodeType.Table,
  ].includes(node.type);
}
