import type { ApiErrorCode } from '@stickly/shared';

const ERROR_MESSAGES: Record<ApiErrorCode, string> = {
  BAD_LINK: 'That is not an X post link. Paste a link like x.com/name/status/123.',
  POST_NOT_FOUND: 'We could not open that post. It may be deleted or private.',
  NO_MEDIA: 'This post has no photo, GIF or video.',
  TOO_LARGE: 'That file is too big to convert here.',
  UNSUPPORTED_MEDIA: 'This media format is not supported.',
  RATE_LIMITED: 'Too many requests. Try again in a minute.',
  UPSTREAM_FAILED: 'We could not reach X right now.',
  INTERNAL: 'Something went wrong. Please try again.',
};

export function messageForErrorCode(code: ApiErrorCode): string {
  return ERROR_MESSAGES[code] ?? ERROR_MESSAGES.INTERNAL;
}
