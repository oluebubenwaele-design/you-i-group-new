import app from './platform/src/server.js';
import { createServer } from 'node:http';
import { httpServerHandler } from 'cloudflare:node';

// Use the Workers-compatible Node HTTP implementation directly.
// Express 4's app.listen() imports the legacy "http" alias, which can
// resolve to an unimplemented compatibility shim in this bundle.
const server = createServer(app);
server.listen(3000);
const api = httpServerHandler({ port: 3000 });

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    if (pathname === '/health' || pathname.startsWith('/api/')) {
      return api.fetch(request, env, ctx);
    }
    return env.ASSETS.fetch(request);
  }
};
