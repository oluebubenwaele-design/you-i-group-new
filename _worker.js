import app from './platform/src/server.js';
import { handleAsNodeRequest } from 'cloudflare:node';

// Express creates its Node HTTP server through app.listen(). Cloudflare's
// Workers runtime bridges that server to incoming Fetch requests.
app.listen(3000);

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);

    if (pathname === '/health' || pathname.startsWith('/api/')) {
      return handleAsNodeRequest(3000, request);
    }

    return env.ASSETS.fetch(request);
  }
};
