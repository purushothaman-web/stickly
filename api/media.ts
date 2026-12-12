import { handleMedia } from '../apps/api/src/handlers/media.js';

export const runtime = 'nodejs';

export async function GET(request: Request): Promise<Response> {
  return handleMedia(request);
}
