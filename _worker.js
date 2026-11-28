import app from './platform/src/server.js';
import { handleAsNodeRequest } from 'cloudflare:node';

// Express creates its Node HTTP server through app.listen(). Cloudflare's
// Workers runtime bridges that server to incoming Fetch requests.
app.listen(3000);

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);

    // Serve the public company directory directly at the Worker edge.
    // This route is static by design: customer business selection must not
    // depend on Express, the Node compatibility bridge, or the database.
    if (pathname === '/api/v1/companies') {
      const companies = [
        { slug: 'structural', name: 'STRUCTURAL', summary: 'Company workspace. Business scope and service details to be confirmed by management.' },
        { slug: 'sweep-feet-cleaning-services', name: 'SWEEP FEET CLEANING SERVICES', summary: 'Residential and commercial cleaning, fumigation/pest control, upholstery and rug washing, and cleaning products.' },
        { slug: 'you-and-i-autos', name: 'YOU & I AUTOS', summary: 'Company workspace. Service and inventory details to be configured by management.' },
        { slug: 'you-and-i-creation', name: 'YOU & I CREATION', summary: 'Interior design, decoration, 3D visualisation, space planning, renovation and home/interior products.' },
        { slug: 'you-and-i-management', name: 'YOU & I MANAGEMENT', summary: 'Talent, PR, marketing, branding and digital media.' }
      ];
      return new Response(JSON.stringify({ companies }), {
        headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
      });
    }

    if (pathname === '/health' || pathname.startsWith('/api/')) {
      return handleAsNodeRequest(3000, request);
    }

    return env.ASSETS.fetch(request);
  }
};
