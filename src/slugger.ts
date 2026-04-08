// GFM-style slug: lowercase, spaces→hyphens, strip special chars
export function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// Tracks used slugs so duplicate headings get -1, -2, etc.
export class SlugTracker {
  private slugCounts: Map<string, number> = new Map();

  getUniqueSlug(text: string): string {
    const baseSlug = generateSlug(text);
    const count = this.slugCounts.get(baseSlug) || 0;

    this.slugCounts.set(baseSlug, count + 1);

    if (count === 0) {
      return baseSlug;
    }
    return `${baseSlug}-${count}`;
  }

  reset(): void {
    this.slugCounts.clear();
  }
}

export interface TocEntry {
  level: number;
  text: string;
  slug: string;
}

export function renderToc(entries: TocEntry[]): string {
  if (entries.length === 0) return '';

  const lines: string[] = ['<nav class="toc">', '<ul>'];
  let currentLevel = entries[0].level;

  for (const entry of entries) {
    while (entry.level > currentLevel) {
      lines.push('<ul>');
      currentLevel++;
    }
    while (entry.level < currentLevel) {
      lines.push('</ul>');
      currentLevel--;
    }
    lines.push(`<li><a href="#${entry.slug}">${entry.text}</a></li>`);
  }

  while (currentLevel > entries[0].level) {
    lines.push('</ul>');
    currentLevel--;
  }

  lines.push('</ul>', '</nav>');
  return lines.join('\n');
}
