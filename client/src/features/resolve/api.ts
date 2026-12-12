import type { ApiErrorResponse, ResolveResponse } from '../../types/api';
import { messageForErrorCode } from '../../lib/errors';

export class ResolveError extends Error {
  constructor(
    message: string,
    public readonly allowUploadFallback = false,
  ) {
    super(message);
    this.name = 'ResolveError';
  }
}

export async function resolvePost(url: string): Promise<ResolveResponse> {
  if (!navigator.onLine) {
    throw new ResolveError('You are offline. Check your connection.');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);

  try {
    const res = await fetch(`/api/resolve?url=${encodeURIComponent(url)}`, {
      signal: controller.signal,
    });

    if (!res.ok) {
      let body: ApiErrorResponse | null = null;
      try {
        body = (await res.json()) as ApiErrorResponse;
      } catch {
        // ignore JSON parse failure
      }
      const code = body?.error?.code ?? 'INTERNAL';
      const allowUpload = code === 'UPSTREAM_FAILED';
      throw new ResolveError(messageForErrorCode(code), allowUpload);
    }

    return (await res.json()) as ResolveResponse;
  } catch (err) {
    if (err instanceof ResolveError) throw err;
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ResolveError('The request timed out. Please try again.', true);
    }
    throw new ResolveError('We could not reach X right now.', true);
  } finally {
    clearTimeout(timer);
  }
}
