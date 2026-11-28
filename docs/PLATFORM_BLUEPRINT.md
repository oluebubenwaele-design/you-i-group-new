# YOU & I GROUP OF COMPANIES — Digital Platform Blueprint

**Status:** Project vision and scope baseline  
**Primary repository:** `oluebubenwaele-design/you-i-group-new`  
**Approved visual direction:** Existing black, deep navy, gold and champagne homepage concept. Preserve the approved design.

## 1. Product vision

Build one connected digital business ecosystem for YOU & I GROUP OF COMPANIES, consisting of:
- A public corporate website.
- Five distinct company destinations under the parent group.
- A shared customer experience for accounts, enquiries, orders, bookings and notifications.
- A central administration system with company-scoped permissions.
- Android and iOS customer applications.
- The backend, database, integrations, analytics, hosting, security, maintenance and operational documentation required to run the ecosystem.

This is a real operating platform, not only a brochure website. Do not represent a feature as operational until it has been implemented, connected and tested.

## 2. Group structure

The parent group is the umbrella identity. Each company retains its own identity, content, catalogue, service processes and authorised staff.

| Business | Confirmed positioning / content | Items requiring business confirmation |
|---|---|---|
| YOU & I CREATION | Interior design, decoration, 3D visualisation, space planning, renovation, bespoke furniture, residential/hospitality/office/commercial interiors, and home/interior products | Product catalogue, prices, delivery rules, service enquiry and inspection rules |
| YOU & I MANAGEMENT | Talent management, PR, marketing, branding, digital media and digital business solutions | Exact service packages, portfolio, team and delivery workflow |
| SWEEP FEET CLEANING SERVICES | Residential and commercial cleaning, fumigation/pest control, chair and rug washing, cleaning products | Product catalogue, service areas, booking and treatment details |
| YOU & I AUTOS | Dedicated automobile business | Exact vehicle, product and service offering; inventory and sales process |
| STRUCTURAL | Dedicated business | Exact service scope, portfolio and project process |

Do not invent offerings, credentials, prices, stock, guarantees or project history for any company. Unknown business details remain clearly marked for management confirmation.

## 3. Public website

### Parent-group experience
- Approved group homepage and identity.
- About the group, vision, values and business directory.
- Dedicated company pages and clear navigation between them.
- Group contact details, location and social channels.
- Responsive, accessible and search-engine-friendly pages.
- Enquiry routing to the correct company.
- Privacy, terms, delivery, refund and cancellation policies as applicable.

### Company destinations
Each company page should support:
- Its own introduction, services, products (where applicable), images and portfolio.
- Clear calls to action.
- Company-specific enquiries and contact routes.
- Relevant FAQs and process explanations.
- Company-specific search metadata and share previews.

Keep the five companies distinct. Shared infrastructure must not make their public identities or business operations indistinguishable.

## 4. Customer commerce and service journeys

### Product commerce
- Categories, search, product detail, images, prices and available variants.
- Stock/availability controls where inventory is managed.
- Cart, checkout, delivery address and delivery method.
- Payment-provider integration and verified payment status.
- Order confirmation, fulfilment status and customer order history.
- Order administration, cancellation/refund handling according to approved policies.

Only companies with confirmed products should have active commerce catalogues. Product purchases and service enquiries are separate flows.

### Service enquiries and bookings
- Choose a company and service.
- Review service information and submit an enquiry/request.
- Collect only the information required for that service.
- Allow supporting image/file uploads where useful.
- Route the request to the responsible team.
- Support review, inspection, quotation, approval, scheduling, work-in-progress and completion stages as applicable.
- Do not auto-confirm a service that requires management review, inspection or a quotation.

## 5. Customer accounts

- Secure registration, sign-in, sign-out and password recovery.
- Customer profile and delivery addresses.
- Order history and order details.
- Service requests, booking details and status history.
- Payment references/status, without storing raw card data.
- Customer notifications and support conversations where enabled.
- Clear consent and privacy controls.

## 6. Central administration

A single administration portal with role-based and company-scoped access.

### Group-level management
- Manage group pages, company profiles and shared settings.
- Manage staff accounts, roles and permissions.
- View group-wide activity and approved consolidated reports.
- Configure integrations and operational settings.
- Review audit history for sensitive actions.

### Company-level management
- Manage that company's content, images, products and services.
- Review and assign enquiries.
- Manage orders, bookings, quotations and status updates.
- Update delivery/fulfilment progress.
- Respond to customer support requests.
- View company-level reports.

### Roles to support
- Group super administrator.
- Company administrator.
- Operations/order staff.
- Customer support staff.
- Content/catalogue editor.
- Read-only reporting user.

Access must follow least-privilege principles. Staff for one company must not automatically gain access to another company's private records.

## 7. Notifications and communication

- Email confirmations and operational updates.
- In-app notifications.
- Push notifications for supported mobile clients.
- WhatsApp entry points and, if approved and technically configured, WhatsApp Business messaging integration.
- Contact phone, email and social links.
- Central support inbox/chat with company routing and conversation history.

Third-party messaging, email and push services may require separate accounts, approvals or paid plans. Do not imply these are included at no ongoing cost.

## 8. Mobile applications

Deliver customer-facing Android and iOS apps using the same secure backend and business rules as the website.

Core app capabilities:
- Company directory and company pages.
- Product and service discovery.
- Customer registration and login.
- Cart, checkout and payment for eligible products.
- Service enquiries and bookings.
- Order/request tracking.
- Notifications.
- Customer support and contact options.

Prepare store descriptions, icons, screenshots, privacy disclosures and release builds. App Store and Play Store publication is subject to the group's developer accounts, platform policies and approvals. A web app/PWA may be used as an interim convenience, but must not be misrepresented as the native Android/iOS deliverables.

## 9. Technical foundation

The production system requires:
- Frontend website and mobile clients.
- Backend API and business logic.
- Relational database and data migrations.
- Secure authentication and role-based authorisation.
- File/image storage.
- Payment integration with server-side payment verification and webhook handling.
- Email, WhatsApp and push integrations as approved.
- Hosting, domain and deployment configuration.
- Secrets management; never commit API keys or credentials.
- Backups, monitoring, logging and recovery procedures.
- Automated tests and deployment checks.
- Privacy, security and data-retention controls.

Technology choices must be made after auditing the current repository, hosting setup, available accounts, cost constraints and required app-store targets. Avoid introducing paid dependencies without identifying the cost and obtaining approval.

## 10. Analytics and search visibility

- Search-friendly page titles, descriptions, canonical URLs and structured page hierarchy.
- Sitemap, robots rules and search-console setup.
- Optimised images, responsive layouts and performance checks.
- Analytics for website visits, company-page engagement, enquiries and conversion events.
- Commerce and app analytics where appropriate and consent-compliant.
- Group-level and company-level reporting with access controls.

## 11. Delivery and acceptance stages

1. **Audit and requirements:** inspect the existing website, repository, deployment, brand assets, company content and operational requirements.
2. **Information architecture and UX:** define sitemap, customer journeys, company templates, app screens and admin workflows.
3. **Foundation:** choose and configure the backend, database, authentication, storage, environments and deployment pipeline.
4. **Website and company pages:** implement the approved responsive site and verified company information.
5. **Commerce and service workflows:** build catalogues, cart, checkout, enquiries, bookings, order/request tracking and admin workflows.
6. **Administration and integrations:** role permissions, notifications, support, payments, WhatsApp and analytics.
7. **Mobile apps:** build and connect Android/iOS clients to the shared backend.
8. **Quality assurance:** test security, permissions, forms, payments, workflows, mobile layouts, accessibility, performance and recovery.
9. **Launch and handover:** deploy, submit apps, provide access, documentation, training and maintenance arrangements.

A stage is accepted only against agreed tests and deliverables. Timelines and budgets should be set after the technical audit and requirements are confirmed.

## 12. Decisions and information required from management

The following are explicit discovery items, not assumptions:
- Final official group domain and email provider.
- Confirmed business descriptions, logos, imagery and portfolios for all five companies.
- Exact services, products, prices, stock and service areas for each business.
- Payment provider and settlement accounts.
- Delivery/fulfilment arrangements and service booking rules.
- Staff names/roles and company access boundaries.
- Refund, cancellation, privacy and terms policies.
- WhatsApp Business account and approved integration method.
- Existing hosting, backend, database and app-store developer accounts.
- Approved recurring budget for hosting, payment fees, messaging, email, storage, analytics and maintenance.

## 13. Non-negotiable project principles

- Preserve the approved group website design unless management requests a change.
- Keep each company distinct while sharing the platform infrastructure.
- Do not copy BUYMORE/client-specific content, prices, investment figures or payment terms into this project.
- Do not fabricate company capabilities or customer-facing claims.
- Do not expose secrets in source code or commit history.
- Do not process or mark a payment as successful based only on a browser response; verify it server-side.
- Do not grant broad cross-company access by default.
- Do not claim app publication, integrations, payments or live functionality before verification.
- Provide a usable, maintainable handover rather than a visual mock-up alone.
