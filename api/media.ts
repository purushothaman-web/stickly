import { handleMedia } from './_lib/handlers/media.js';

export const runtime = 'nodejs';

export async function GET(request: Request): Promise<Response> {
  return handleMedia(request);
}
