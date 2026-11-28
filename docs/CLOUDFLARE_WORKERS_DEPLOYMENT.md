# Cloudflare Workers deployment

The production runtime for the full-stack site is a Cloudflare Worker built with the Wrangler version pinned in the root `package.json`. The older Pages deployment used Cloudflare's bundled Wrangler 3.114.17 and failed while bundling Node's HTTP server APIs. Do not use the Pages build pipeline to deploy the API Worker.

## Repository configuration

- Worker name: `you-i-group-platform`
- Git repository: `oluebubenwaele-design/you-i-group-new`
- Production branch: `main`
- Root directory: repository root
- Build command: `npm run build`
- Deploy command: `npx wrangler deploy --config wrangler.worker.json`
- Wrangler version: `4.169.0` from the root package manifest
- Worker entry point: `_worker.js`
- Static assets: generated into `dist/`; backend source is not copied into the public asset directory.

The Worker serves website and portal assets from the `ASSETS` binding. API and health requests are routed to the Express app through Cloudflare's Node HTTP bridge.

## One-time Cloudflare dashboard setup

1. Open **Workers & Pages** and choose **Create application** → **GitHub**.
2. Select repository `you-i-group-new` under `oluebubenwaele-design`.
3. Create the Worker with the exact name `you-i-group-platform`.
4. Set the production branch to `main` and the root directory to the repository root.
5. In **Settings → Builds**, set:
   - Build command: `npm run build`
   - Deploy command: `npx wrangler deploy --config wrangler.worker.json`
6. Save and let the first build run. Workers Builds uses the Wrangler version pinned in `package.json`, unlike the old Pages uploader.
7. In **Settings → Variables and Secrets**, add these as encrypted secrets:
   - `DATABASE_URL` — the Neon PostgreSQL connection string for the existing `you-i-group-platform` production database.
   - `JWT_ACCESS_SECRET` — a newly generated random secret of at least 32 characters.
   - `JWT_REFRESH_SECRET` — a different newly generated random secret of at least 32 characters.
8. Save the secrets and trigger a new deployment.

The existing Pages project's secrets do not automatically transfer to this Worker. Do not paste secret values into GitHub, source files, build variables, or chat. Rotate the JWT secrets rather than reusing any value previously exposed in conversation.

The Worker configuration sets `NODE_ENV=production`. Same-origin requests are allowed automatically. If a separate trusted website origin must call this API, add it to the optional comma-separated `CORS_ORIGINS` runtime variable.

## Verification

After deployment, test:

- `/health` returns JSON with `status: "ok"` and `database: "connected"`.
- `/` serves the group homepage.
- `/management.html` serves the management entry page.
- `/platform/customer/` and `/platform/admin/` serve the customer and management portals.
- `/api/v1/companies` returns the active company directory.

Keep the old Pages project available as a fallback until these checks pass. Once the Worker is verified, point the intended production domain to the Worker and stop relying on the failed Pages Function deployment.

## Cost

Workers Builds and Workers Free plan usage may be sufficient for initial low-volume testing, subject to Cloudflare's current free limits. This configuration does not create a paid Render service or require a paid hosting subscription. Check Cloudflare's current limits before a public high-traffic launch.
