# YOU & I GROUP Platform — Clean Rebuild

This is a new platform foundation on its own branch. It does not connect to or reuse the legacy Zara database or API. The approved public homepage remains on the original `main` branch.

## Architecture
- PostgreSQL is the system of record.
- One group identity with five company workspaces.
- Company-scoped staff memberships and role permissions.
- Versioned API at `/api/v1`.
- Responsive management dashboard in `admin/`.
- Public website and future mobile clients use the same API.

## Current API foundation
- Health check and public company directory.
- Customer registration, login, token refresh and profile.
- Public product/service catalogue endpoint.
- Public customer enquiries and service-request intake.
- Authenticated company workspace and enquiry management.
- Enquiry status changes are recorded in the activity log.
- Security baseline: password hashing, short-lived access tokens, rate limits, input validation, security headers and production CORS allowlisting.

## Management dashboard
The initial dashboard is in `admin/index.html` and `admin/app.js`. It supports staff sign-in, workspace selection and viewing the latest enquiries. Set `window.YI_API_URL` before loading the dashboard when the API is hosted on a different origin. The dashboard is a starter operations screen, not the completed management suite.

## First-time setup
1. Create a new PostgreSQL database dedicated to this rebuild.
2. Apply migrations in numerical order from `db/migrations/`.
3. Copy `.env.example` to `.env`; set database URL and two independent random JWT secrets of at least 32 characters.
4. Set `CORS_ORIGINS` to the exact website/dashboard origins. It is mandatory in production.
5. Install dependencies with `npm install`.
6. Create the first group owner once: set `OWNER_NAME`, `OWNER_EMAIL` or `OWNER_PHONE`, and a strong `OWNER_PASSWORD` in the private environment, then run `npm run owner:create`. Remove the one-time owner variables after provisioning.
7. Start the API with `npm run dev`.

Never commit real credentials or put secrets in browser code. Do not use the old Zara database or API for this rebuild.

## Company workspaces
- YOU & I CREATION
- YOU & I MANAGEMENT
- SWEEP FEET CLEANING SERVICES
- YOU & I AUTOS
- STRUCTURAL

No unconfirmed service catalogue is seeded for YOU & I AUTOS or STRUCTURAL.

## Remaining build
Customer cart and checkout, order fulfilment, payment-provider verification, full service booking/project management, support inbox, notifications, media storage, staff provisioning UI, reporting, customer portal, production deployment and mobile applications are not yet complete. Payment, messaging and hosting services must be selected and any costs approved before paid provisioning.
