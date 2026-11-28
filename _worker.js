// Keep the public business directory independent from Express, Node HTTP
// compatibility, database connections, and server-only environment secrets.
// Load the application only when a request actually needs a dynamic API route.
let nodeBridgePromise;

async function handleNodeRequest(request) {
  if (!nodeBridgePromise) {
    nodeBridgePromise = Promise.all([
      import('./platform/src/server.js'),
      import('cloudflare:node')
    ]).then(([serverModule, nodeModule]) => {
      const app = serverModule.default;
      app.listen(3000);
      return nodeModule.handleAsNodeRequest;
    }).catch(error => {
      // Allow a later request to retry initialization after a transient failure.
      nodeBridgePromise = undefined;
      throw error;
    });
  }

  const handleAsNodeRequest = await nodeBridgePromise;
  return handleAsNodeRequest(3000, request);
}

const companies = [
  { slug: 'structural', name: 'STRUCTURAL', summary: 'Company workspace. Business scope and service details to be confirmed by management.' },
  { slug: 'sweep-feet-cleaning-services', name: 'SWEEP FEET CLEANING SERVICES', summary: 'Residential and commercial cleaning, fumigation/pest control, upholstery and rug washing, and cleaning products.' },
  { slug: 'you-and-i-autos', name: 'YOU & I AUTOS', summary: 'Company workspace. Service and inventory details to be configured by management.' },
  { slug: 'you-and-i-creation', name: 'YOU & I CREATION', summary: 'Interior design, decoration, 3D visualisation, space planning, renovation and home/interior products.' },
  { slug: 'you-and-i-management', name: 'YOU & I MANAGEMENT', summary: 'Talent, PR, marketing, branding and digital media.' }
];

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);

    // This endpoint is intentionally served before loading the application.
    // It remains available even if the database, secrets, or Node bridge fail.
    if (pathname === '/api/v1/companies') {
      return new Response(JSON.stringify({ companies }), {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store'
        }
      });
    }

    if (pathname === '/health' || pathname.startsWith('/api/')) {
      return handleNodeRequest(request);
    }

    return env.ASSETS.fetch(request);
  }
};
