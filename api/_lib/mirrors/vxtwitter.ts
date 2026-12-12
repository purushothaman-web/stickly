import type { MediaType } from '../types.js';
import {
  MirrorNotFoundError,
  MirrorUpstreamError,
  type MirrorAdapter,
  type NormalizedMediaItem,
  type NormalizedPost,
} from './types.js';

interface VxMediaItem {
  type?: string;
  url?: string;
  thumbnail_url?: string;
  size?: { width?: number; height?: number };
  duration_millis?: number;
}

interface VxResponse {
  tweetID?: string;
  user_screen_name?: string;
  media_extended?: VxMediaItem[];
  error?: string;
}

function mapVxType(raw: string | undefined): MediaType | null {
  if (raw === 'image' || raw === 'photo') return 'photo';
  if (raw === 'gif') return 'gif';
  if (raw === 'video') return 'video';
  return null;
}

export function normalizeVxTwitter(data: VxResponse, fallbackUser: string, fallbackId: string): NormalizedPost {
  if (data.error) {
    throw new MirrorNotFoundError(data.error);
  }
  if (!data.tweetID && !data.user_screen_name && !Array.isArray(data.media_extended)) {
    throw new MirrorUpstreamError('Malformed vxtwitter payload');
  }

  const rawMedia = Array.isArray(data.media_extended) ? data.media_extended : [];
  const media: NormalizedMediaItem[] = [];

  for (const item of rawMedia) {
    const type = mapVxType(item.type);
    if (!type || !item.url) continue;

    const normalized: NormalizedMediaItem = {
      type,
      url: item.url,
      thumbUrl: item.thumbnail_url || item.url,
      width: typeof item.size?.width === 'number' && item.size.width > 0 ? item.size.width : 512,
      height: typeof item.size?.height === 'number' && item.size.height > 0 ? item.size.height : 512,
    };
    if (type !== 'photo' && typeof item.duration_millis === 'number' && item.duration_millis > 0) {
      normalized.durationSec = item.duration_millis / 1000;
    }
    media.push(normalized);
  }

  return {
    id: data.tweetID || fallbackId,
    author: data.user_screen_name || fallbackUser,
    media,
  };
}

export function createVxTwitterAdapter(baseUrl = 'https://api.vxtwitter.com'): MirrorAdapter {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  return {
    name: 'vxtwitter',
    async fetchPost(user, id, signal) {
      const res = await fetch(`${cleanBase}/${encodeURIComponent(user)}/status/${encodeURIComponent(id)}`, {
        signal,
        headers: {
          'User-Agent': 'SticklyResolver/1.0 (+https://github.com/purushothaman-web/stickly)',
          Accept: 'application/json',
        },
      });

      if (res.status === 404 || res.status === 401) {
        throw new MirrorNotFoundError(`vxtwitter HTTP ${res.status}`);
      }
      if (!res.ok) {
        throw new MirrorUpstreamError(`vxtwitter HTTP ${res.status}`);
      }

      let data: VxResponse;
      try {
        data = (await res.json()) as VxResponse;
      } catch {
        throw new MirrorUpstreamError('vxtwitter invalid JSON');
      }

      return normalizeVxTwitter(data, user, id);
    },
  };
}
