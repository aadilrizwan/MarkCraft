export interface FrontmatterResult {
  metadata: Record<string, string>;
  content: string;
}

// Parses YAML-ish key:value frontmatter between --- delimiters.
export function parseFrontmatter(input: string): FrontmatterResult {
  const lines = input.split('\n');

  if (lines.length === 0 || lines[0].trim() !== '---') {
    return { metadata: {}, content: input };
  }

  let closingIndex = -1;
  for (let i = 1; i < lines.length; i++) {
    if (lines[i].trim() === '---') {
      closingIndex = i;
      break;
    }
  }

  if (closingIndex === -1) {
    return { metadata: {}, content: input };
  }

  const metadata: Record<string, string> = {};
  for (let i = 1; i < closingIndex; i++) {
    const line = lines[i].trim();
    if (line === '' || line.startsWith('#')) continue;

    const colonIndex = line.indexOf(':');
    if (colonIndex === -1) continue;

    const key = line.slice(0, colonIndex).trim();
    const value = line.slice(colonIndex + 1).trim();

    if (key.length > 0) {
      metadata[key] = value;
    }
  }

  const content = lines.slice(closingIndex + 1).join('\n').replace(/^\n+/, '');
  return { metadata, content };
}

export function hasFrontmatter(input: string): boolean {
  const firstLine = input.split('\n')[0];
  return firstLine?.trim() === '---';
}

export function serializeFrontmatter(metadata: Record<string, string>): string {
  const lines = ['---'];
  for (const [key, value] of Object.entries(metadata)) {
    lines.push(`${key}: ${value}`);
  }
  lines.push('---');
  return lines.join('\n');
}
