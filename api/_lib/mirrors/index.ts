import { createFxTwitterAdapter } from './fxtwitter.js';
import { createVxTwitterAdapter } from './vxtwitter.js';
import {
  MirrorNotFoundError,
  MirrorUpstreamError,
  type MirrorAdapter,
  type NormalizedPost,
} from './types.js';

export * from './types.js';
export { createFxTwitterAdapter, normalizeFxTwitter } from './fxtwitter.js';
export { createVxTwitterAdapter, normalizeVxTwitter } from './vxtwitter.js';

export async function resolveFromMirrors(
  user: string,
  id: string,
  adapters: MirrorAdapter[] = [
    createFxTwitterAdapter(process.env.MIRROR_PRIMARY),
    createVxTwitterAdapter(process.env.MIRROR_FALLBACK),
  ],
  timeoutMs = 6000,
): Promise<{ post: NormalizedPost; mirror: string }> {
  let lastError: unknown;

  for (const adapter of adapters) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const post = await adapter.fetchPost(user, id, controller.signal);
      return { post, mirror: adapter.name };
    } catch (err) {
      if (err instanceof MirrorNotFoundError) {
        throw err;
      }
      lastError = err;
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError instanceof Error ? lastError : new MirrorUpstreamError('All mirrors failed');
}
