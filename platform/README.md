# YOU & I GROUP Platform — Clean Rebuild

This is a new platform foundation on its own branch. It does not connect to or reuse the legacy Zara database or API. The approved public homepage remains on the original `main` branch.

## Architecture
- PostgreSQL is the system of record.
- One group identity with five company workspaces.
- Company-scoped staff memberships and role permissions.
- Versioned API at `/api/v1`.
- Responsive management dashboard in `admin/`.
- Public website, customer portal, management dashboard and future mobile clients use the same API.

## Current API foundation
- Health check and public company directory.
- Customer registration, login, token refresh and profile.
- Public product/service catalogue endpoint.
- Public customer enquiries and service-request intake, with optional account association.
- Customer portal: registration/sign-in, product catalogue, cart, order requests, booking requests and order/service-request history.
- Staff workflows: company-scoped order fulfilment updates, service-request review, inspection scheduling, quotation and project status updates.
- Authenticated company workspace and enquiry management.
- Enquiry status changes are recorded in the activity log.
- Security baseline: password hashing, short-lived access tokens, mandatory TOTP two-factor authentication for management accounts, rate limits, input validation, security headers and production CORS allowlisting.

## Management dashboard
The initial dashboard is in `admin/index.html` and `admin/app.js`. It supports staff sign-in, workspace selection, enquiries, order fulfilment and service-request status management. The customer portal is in `customer/index.html` and `customer/app.js`; it supports customer accounts, browsing published catalogues, cart/order requests, service/booking requests and account history. Set `window.YI_API_URL` before loading either interface when the API is hosted on a different origin. These are starter portals, not the completed management suite.

## Zero-cost deployment path
- The repository root includes `render.yaml`, which defines a separate Render web service on the free plan for this API. It does not alter or reuse the Zara service.
- Use a separate Neon free PostgreSQL project for this platform. Do not connect the legacy Zara database.
- Free hosting can sleep when idle and may have usage limits; it is suitable for a no-cost initial launch, not a guarantee of uninterrupted uptime.
- The Render blueprint generates independent JWT secrets. `DATABASE_URL` and `CORS_ORIGINS` must be added privately in the Render service environment before the API can start.

## First-time setup
1. Create a separate free PostgreSQL project on Neon for this rebuild.
2. The API startup applies numbered migrations automatically and records them in `schema_migrations`.
3. Copy `.env.example` to `.env`; set database URL and two independent random JWT secrets of at least 32 characters.
4. Set `CORS_ORIGINS` to the exact website/dashboard origins. It is mandatory in production.
5. Install dependencies with `npm install`.
6. Create the first group owner once: set `OWNER_NAME`, `OWNER_EMAIL` or `OWNER_PHONE`, and a strong `OWNER_PASSWORD` in the private environment, then run `npm run owner:create`. Remove the one-time owner variables after provisioning.
7. Start the API with `npm run dev` (the production `npm start` command runs migrations first). For hosted deployment, create the Render Blueprint from the repository's `render.yaml`, then add the Neon connection string and exact website origin privately in the Render environment. Never paste credentials into chat or commit them.

Never commit real credentials or put secrets in browser code. Do not use the old Zara database or API for this rebuild.

## Company workspaces
- YOU & I CREATION
- YOU & I MANAGEMENT
- SWEEP FEET CLEANING SERVICES
- YOU & I AUTOS
- STRUCTURAL

No unconfirmed service catalogue is seeded for YOU & I AUTOS or STRUCTURAL.

## Remaining build
Payment-provider integration and verified payment webhooks, inventory reservation/deduction after payment, delivery tracking UI, full booking calendar, support inbox, notifications, media storage, staff provisioning UI, reporting, production deployment and mobile applications are not yet complete. Order requests can be created, but payment is not collected. Payment, messaging and hosting services must be selected and any costs approved before paid provisioning.


Management sign-in: all owner/staff accounts must enrol an authenticator app at first login. Every later management login requires a six-digit TOTP code. Customer login cannot authenticate management accounts. Management access tokens are held in memory by the dashboard and are not persisted in browser storage.
