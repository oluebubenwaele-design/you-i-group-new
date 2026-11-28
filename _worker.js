import app from './platform/src/server.js';
import { httpServerHandler } from 'cloudflare:node';

app.listen(3000);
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
