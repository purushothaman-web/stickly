export type MediaType = 'photo' | 'gif' | 'video';

export interface MediaItem {
  index: number;
  type: MediaType;
  width: number;
  height: number;
  durationSec?: number;
  mediaUrl: string;
  thumbUrl: string;
}

export interface PostMeta {
  id: string;
  author: string;
}

export interface ResolveResponse {
  post: PostMeta;
  media: MediaItem[];
}

export type ApiErrorCode =
  | 'BAD_LINK'
  | 'POST_NOT_FOUND'
  | 'NO_MEDIA'
  | 'TOO_LARGE'
  | 'UNSUPPORTED_MEDIA'
  | 'RATE_LIMITED'
  | 'UPSTREAM_FAILED'
  | 'INTERNAL';

export interface ApiErrorResponse {
  error: {
    code: ApiErrorCode;
    message: string;
  };
}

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
