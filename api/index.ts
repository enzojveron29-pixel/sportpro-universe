import type { IncomingMessage, ServerResponse } from 'http';
import { createServer } from '../server.ts';

let appReady: ReturnType<typeof createServer> | undefined;

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    const url = new URL(req.url || '/', 'http://localhost');
    const path = url.searchParams.get('__sportpro_path');
    if (path !== null) {
      url.searchParams.delete('__sportpro_path');
      req.url = `/api/${path}${url.search}`;
    }
    const app = await (appReady ??= createServer());
    app(req as Parameters<typeof app>[0], res as Parameters<typeof app>[1]);
  } catch {
    res.statusCode = 503;
    res.end('No se pudo iniciar SPORTPRO.');
  }
}
