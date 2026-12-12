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
