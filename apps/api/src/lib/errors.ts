import type { ApiErrorCode, ApiErrorResponse } from '@stickly/shared';

export function jsonError(
  status: number,
  code: ApiErrorCode,
  message: string,
  extraHeaders?: Record<string, string>,
): Response {
  const body: ApiErrorResponse = { error: { code, message } };
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=0, s-maxage=30',
      ...extraHeaders,
    },
  });
}
