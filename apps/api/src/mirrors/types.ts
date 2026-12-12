import type { MediaType } from '@stickly/shared';

export interface NormalizedMediaItem {
  type: MediaType;
  url: string;
  thumbUrl: string;
  width: number;
  height: number;
  durationSec?: number;
}

export interface NormalizedPost {
  id: string;
  author: string;
  media: NormalizedMediaItem[];
}

export class MirrorNotFoundError extends Error {
  constructor(message = 'Post not found or private') {
    super(message);
    this.name = 'MirrorNotFoundError';
  }
}

export class MirrorUpstreamError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MirrorUpstreamError';
  }
}

export interface MirrorAdapter {
  name: string;
  fetchPost(user: string, id: string, signal: AbortSignal): Promise<NormalizedPost>;
}
