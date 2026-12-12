import type { MediaType } from '../types.js';
import {
  MirrorNotFoundError,
  MirrorUpstreamError,
  type MirrorAdapter,
  type NormalizedMediaItem,
  type NormalizedPost,
} from './types.js';

interface FxMediaItem {
  type?: string;
  url?: string;
  thumbnail_url?: string;
  width?: number;
  height?: number;
  duration?: number;
}

interface FxResponse {
  code?: number;
  message?: string;
  tweet?: {
    id?: string;
    author?: { screen_name?: string };
    media?: {
      all?: FxMediaItem[];
    };
  };
}

function mapType(raw: string | undefined): MediaType | null {
  if (raw === 'photo' || raw === 'gif' || raw === 'video') return raw;
  if (raw === 'image') return 'photo';
  return null;
}

export function normalizeFxTwitter(data: FxResponse, fallbackUser: string, fallbackId: string): NormalizedPost {
  if (data.code === 404 || data.code === 401) {
    throw new MirrorNotFoundError(data.message || 'Post not found');
  }
  if (!data.tweet || typeof data.tweet !== 'object') {
    throw new MirrorUpstreamError('Malformed fxtwitter payload: missing tweet');
  }

  const all = Array.isArray(data.tweet.media?.all) ? data.tweet.media.all : [];
  const media: NormalizedMediaItem[] = [];

  for (const item of all) {
    const type = mapType(item.type);
    if (!type || !item.url) continue;

    const normalized: NormalizedMediaItem = {
      type,
      url: item.url,
      thumbUrl: item.thumbnail_url || item.url,
      width: typeof item.width === 'number' && item.width > 0 ? item.width : 512,
      height: typeof item.height === 'number' && item.height > 0 ? item.height : 512,
    };
    if (type !== 'photo' && typeof item.duration === 'number' && item.duration > 0) {
      normalized.durationSec = item.duration;
    }
    media.push(normalized);
  }

  return {
    id: data.tweet.id || fallbackId,
    author: data.tweet.author?.screen_name || fallbackUser,
    media,
  };
}

export function createFxTwitterAdapter(baseUrl = 'https://api.fxtwitter.com'): MirrorAdapter {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  return {
    name: 'fxtwitter',
    async fetchPost(user, id, signal) {
      const res = await fetch(`${cleanBase}/${encodeURIComponent(user)}/status/${encodeURIComponent(id)}`, {
        signal,
        headers: {
          'User-Agent': 'SticklyResolver/1.0 (+https://github.com/purushothaman-web/stickly)',
          Accept: 'application/json',
        },
      });

      if (res.status === 404 || res.status === 401) {
        throw new MirrorNotFoundError(`fxtwitter HTTP ${res.status}`);
      }
      if (!res.ok) {
        throw new MirrorUpstreamError(`fxtwitter HTTP ${res.status}`);
      }

      let data: FxResponse;
      try {
        data = (await res.json()) as FxResponse;
      } catch {
        throw new MirrorUpstreamError('fxtwitter invalid JSON');
      }

      return normalizeFxTwitter(data, user, id);
    },
  };
}
