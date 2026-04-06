const URL_REGEX = /(?<!\]\()https?:\/\/[^\s<>\])"]+/g;
const EMAIL_REGEX = /(?<![<\w])([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})(?![>\w])/g;

export interface AutolinkResult {
  text: string;
  url: string;
  start: number;
  end: number;
  type: 'url' | 'email';
}

export function findAutolinks(text: string): AutolinkResult[] {
  const results: AutolinkResult[] = [];

  let match: RegExpExecArray | null;
  const urlRegex = new RegExp(URL_REGEX.source, 'g');

  while ((match = urlRegex.exec(text)) !== null) {
    let url = match[0];
    // strip trailing punctuation that probably isn't part of the URL
    while (url.length > 0 && /[.,;:!?)'"]+$/.test(url)) {
      url = url.slice(0, -1);
    }

    results.push({
      text: url,
      url: url,
      start: match.index,
      end: match.index + url.length,
      type: 'url',
    });
  }

  const emailRegex = new RegExp(EMAIL_REGEX.source, 'g');
  while ((match = emailRegex.exec(text)) !== null) {
    const email = match[1] || match[0];
    results.push({
      text: email,
      url: `mailto:${email}`,
      start: match.index,
      end: match.index + email.length,
      type: 'email',
    });
  }

  results.sort((a, b) => a.start - b.start);
  return removeOverlaps(results);
}

function removeOverlaps(results: AutolinkResult[]): AutolinkResult[] {
  if (results.length <= 1) return results;

  const filtered: AutolinkResult[] = [results[0]];
  for (let i = 1; i < results.length; i++) {
    const prev = filtered[filtered.length - 1];
    if (results[i].start >= prev.end) {
      filtered.push(results[i]);
    }
  }
  return filtered;
}

export function isValidUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isValidEmail(email: string): boolean {
  return /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email);
}
