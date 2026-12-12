import { handleResolve } from '../apps/api/src/handlers/resolve.js';

export const runtime = 'nodejs';

export async function GET(request: Request): Promise<Response> {
  return handleResolve(request);
}
