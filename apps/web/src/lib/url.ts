const POST_URL_RE =
  /^https?:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/([A-Za-z0-9_]{1,15})\/status\/(\d{1,25})(?:[/?#].*)?$/;

export interface ParsedPost {
  user: string;
  id: string;
}

export function parsePostUrl(input: string): ParsedPost | null {
  const m = input.trim().match(POST_URL_RE);
  if (!m || !m[1] || !m[2]) return null;
  return { user: m[1], id: m[2] };
}
