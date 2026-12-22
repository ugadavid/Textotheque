// Shared syntax only. The main process always checks the final address again.
export function webDestination(value: unknown): string | null {
  if (typeof value !== 'string' || /[\s\p{Cc}\p{Cf}\\<>"\uFFFD]/u.test(value) ||
      /%(?![\da-f]{2})|%(?:0[\da-f]|1[\da-f]|7f)/i.test(value)) return null;
  const authority = /^https?:\/\/([^/?#]+)/i.exec(value)?.[1];
  if (!authority || /[@%]/.test(authority)) return null;
  const parts = /^(\[[^\]]+\]|[^:]+)(?::(\d+))?$/.exec(authority);
  if (!parts || (parts[2] && Number(parts[2]) === 0)) return null;
  try {
    const url = new URL(value);
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || !url.hostname) return null;
    const host = url.hostname;
    if (!host.startsWith('[')) {
      const labels = host.split('.');
      if (host.length > 253 || labels.some(label =>
        !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label))) return null;
      // Do not let the URL parser reinterpret abbreviated, octal or hex IPv4.
      if (/^[\d.]+$/.test(host) && parts[1] !== host) return null;
      if (/^www(?:\.|$)/i.test(host) && labels.length < 3) return null;
    }
    return url.href;
  } catch {
    return null;
  }
}

export interface WebLink {
  start: number;
  end: number;
  destination: string;
}

export function webLinks(text: string): WebLink[] {
  const links: WebLink[] = [];
  // Start at a word separated by whitespace or opening punctuation, never
  // inside a path, mail address, rejected scheme or another URL.
  for (const match of text.matchAll(/(?:^|\s)[«“‘"'(<\[{]*((?:https?:\/\/|www\.)[^\s<>"«»“”‘]+)/giu)) {
    const token = match[1];
    const start = match.index! + match[0].length - token.length;
    const balance: Record<string, number> = { ')': 0, ']': 0, '}': 0 };
    for (const char of token) {
      if (char === '(') balance[')']++;
      else if (char === '[') balance[']']++;
      else if (char === '{') balance['}']++;
      else if (char in balance) balance[char]--;
    }
    let end = token.length;
    while (end) {
      const last = token[end - 1];
      if (balance[last] < 0) balance[last]++;
      else if (!/[.,;:!?…’']/.test(last)) break;
      end--;
    }
    const raw = token.slice(0, end);
    const destination = webDestination(/^www\./i.test(raw) ? 'https://' + raw : raw);
    if (destination) links.push({ start, end: start + end, destination });
  }
  return links;
}
