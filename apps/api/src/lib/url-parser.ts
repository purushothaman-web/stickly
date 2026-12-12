const STATUS_URL_RE =
  /^https?:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/([A-Za-z0-9_]{1,15})\/status\/(\d{1,25})(?:[/?#].*)?$/;

export interface ParsedPostUrl {
  user: string;
  id: string;
}

export function parsePostUrl(input: string): ParsedPostUrl | null {
  const match = input.trim().match(STATUS_URL_RE);
  if (!match || !match[1] || !match[2]) {
    return null;
  }
  return { user: match[1], id: match[2] };
}
