# YOU & I GROUP Platform — Rebuild

This directory is a clean implementation, separate from the legacy Zara service and the existing static presentation site.

## Architecture
- PostgreSQL is the system of record.
- A single group identity with five company workspaces.
- Every operational record is company-scoped.
- Customers can hold one group account and interact with multiple companies.
- Staff access is granted through company-scoped memberships and roles.
- The API is versioned under `/api/v1`.
- Public website and mobile clients consume the same API.

## Company workspaces
- YOU & I CREATION
- YOU & I MANAGEMENT
- SWEEP FEET CLEANING SERVICES
- YOU & I AUTOS
- STRUCTURAL

No unconfirmed service catalogue is seeded for YOU & I AUTOS or STRUCTURAL.

## Local setup
1. Create a PostgreSQL database.
2. Apply `db/migrations/001_initial_schema.sql`.
3. Copy `.env.example` to `.env` and provide secrets locally.
4. Install dependencies with `npm install`.
5. Start the API with `npm run dev`.

Never commit real credentials. Payment providers, Meta credentials, email credentials and app-store credentials are configured only in the deployment secret manager.

## Build sequence
Identity and permissions → company workspaces → public enquiries → catalogues and orders → service workflows → payments → notifications and integrations → customer/staff portals → mobile release.
