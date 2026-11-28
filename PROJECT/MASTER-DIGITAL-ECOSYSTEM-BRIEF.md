# YOU & I GROUP — Complete Digital Ecosystem
## Master project brief and rebuild requirements

## 1. Project instruction

Rebuild the complete digital platform from a clean architectural foundation, using the existing approved YOU & I GROUP public website design as the sole design foundation to preserve.

**Preserve:** approved website branding, visual identity, homepage layout, navigation, five-business introduction sections, imagery direction and existing public-facing design language.

**Rebuild from afresh:** customer portal, authentication/session handling, business workspaces, catalogue and vehicle systems, carts, checkout, orders, service/project workflows, management dashboard, CRM/support, backend, database schema, APIs, integrations and mobile application architecture. Do not patch the broken customer portal as the foundation.

**Hard constraints**
- No Vercel, now or later.
- No Zara or any dependency on the failed Zara project.
- User has agreed to pay for hosting, but hosting provider/plan must be compared and approved before purchase.
- Do not purchase or activate other paid products (email, payment gateway, APIs, messaging, app-store accounts, etc.) without separate approval.
- Do not deploy until the complete build passes documented tests and the user approves deployment.
- Do not claim a feature is complete unless implemented and verified.
- Build one connected ecosystem, not five unrelated applications.

## 2. Business structure

One group, five independent business divisions. Each division needs its own public introduction, dedicated business environment, identity, business information, customer journey, operational data, staff permissions, workflows and reporting. Shared platform services should not cause data or cart crossover.

### YOU & I CREATION
Interior design, interior decoration, 3D visualisation, space planning, renovation, bespoke furniture/custom work, residential, hotels, offices and commercial environments. Also sells furniture, home décor, lighting, accessories, fittings, furnishings and electronics.
- Products: catalogue, categories, images, search, product details, availability, cart, checkout, delivery and order tracking.
- Services/projects: enquiry, project brief, inspection/site visit, quotation, approval, agreement, staged payment where agreed (including 60/30/10 when applicable), project milestones and updates.
- Inspection is free in Asaba; outside Asaba inspection fees may differ and management handles the enquiry. Do not hard-code universal fees.

### YOU & I MANAGEMENT
Talent, PR, marketing, branding, digital media and digital business solutions.
- Service pages, portfolios/case studies where supplied, enquiry forms, briefs, consultations, proposals/quotations, approvals, project milestones, invoices/payments and progress communication.
- Do not force service work into a retail product cart.

### SWEEP FEET CLEANING SERVICES
Residential and commercial cleaning, smoky and liquid fumigation/pest control, chairs/rugs washing and cleaning products.
- Products: catalogue, cart, checkout, delivery and order history.
- Services: service descriptions, location/details, enquiry, quote/booking, scheduling, fulfilment and service updates.

### YOU & I AUTOS
Car sales business, not an assumed repair workshop.
- Vehicle inventory/listings with photos, make, model, trim, year, mileage, condition, specifications, price, location and availability.
- Search, filter, compare, vehicle detail pages, enquiry, purchase request, inspection appointment, reservation/deposit workflow if approved, payment records and vehicle handover/status updates.
- Vehicle purchasing may have a dedicated transaction workflow; do not assume cars are ordinary shippable cart items.

### STRUCTURAL
Civil engineering company.
- Civil engineering capabilities and service pages, supplied project portfolio, project enquiries, consultation, site inspection, request for quotation, tender/proposal documents, approvals, contracts, milestones, project updates and agreed payment schedules.
- Do not invent certifications, services, project history or credentials.

## 3. Public website and business navigation

The existing website remains the public gateway. Every business section must introduce that business and provide a clear action to enter its dedicated business environment. Customers must be able to move from the group homepage to the chosen division and interact with its actual offerings.

Each business environment must have:
- Distinct business identity and relevant content.
- Its own navigation, categories and catalogue/service/project presentation.
- Relevant product purchase or service/project enquiry actions.
- Business-specific contact channels and support routing.
- Clear route back to the group and to other business divisions.

## 4. Unified customer identity and customer portal

One customer account across all five businesses, with a genuinely unified portal and business-specific records.
- Reliable registration, login, logout, session renewal, password reset and account recovery.
- Profile, contact details, saved delivery addresses and communication preferences.
- Orders clearly grouped/labeled by business; order details, status history, payment status and receipts.
- Service enquiries, quotations, appointments, project requests and progress updates.
- Vehicle enquiries, saved vehicles and inspection appointments.
- Support conversations and notifications.
- Customers must be able to switch businesses without errors, losing state, mixing data or misattributing records.

### Separate business carts — mandatory
- A customer can maintain an independent cart for each eligible business.
- Switching business must preserve all other business carts; never clear or merge them.
- Cart view must be available before checkout and show images, names, options, unit prices, editable quantities, remove action, subtotal, applicable delivery/tax/fees and total.
- Cart state must be securely associated with customer and company, including safe guest-to-account merge if guest carts are supported.
- Checkout validates product ownership, current prices, stock/availability, quantity and delivery rules on the server.
- Cross-business checkout should not be assumed. Default to separate checkouts/orders per business unless a deliberately designed and approved group checkout can safely handle separate fulfilment and accounting.

## 5. Product checkout, orders, delivery and payment

- Customer checkout captures appropriate contact and delivery/pickup details.
- Delivery options, fees, coverage and fulfilment are configurable by business; do not assume all companies deliver physical products.
- Create unique order reference and immutable order line snapshots (product name, SKU, price, quantity, company).
- Order lifecycle and status history; management processing; cancellation/refund rules; customer tracking.
- Payment gateway selection by agreement, integration and setup. Compare suitable providers for Nigeria (e.g. Paystack and Flutterwave) and their fees, settlement, supported methods and business onboarding requirements before recommendation.
- Backend creates payment transactions and verifies results server-side; validate webhook signatures, amount, currency, order reference and idempotency. Never trust browser redirect/success message.
- Test/sandbox before live mode. Live keys and activation only after business onboarding and explicit approval.
- Support full payment and agreed deposit/milestone arrangements where the relevant business requires them. Keep service/project invoices distinct from product checkout.

## 6. Service, project, vehicle and civil engineering workflows

Provide fit-for-purpose workflows, not one generic order form:
- Service enquiry and structured request details.
- Quote/inspection/consultation scheduling.
- Quote creation, revision, acceptance/rejection and expiry.
- Appointment calendar and reminders.
- Project/job status, assigned team, milestones, attachments and customer-visible progress.
- Invoices, deposits and milestone payments where applicable.
- YOU & I AUTOS vehicle enquiry and purchase/inspection process.
- STRUCTURAL project/tender enquiry, site inspection, proposal and milestone management.
- Business-specific statuses and permissions configurable by authorised management.

## 7. Central administration dashboard

One central administration platform, with group-wide oversight and independent company workspaces.
- Group administrator: all five companies, shared settings, staff/roles, group reports and cross-business oversight.
- Business administrator/manager/staff: access only to assigned company and permitted functions.
- Manage business information, pages, promotional content, banners and announcements.
- Manage product categories, product records, photos, descriptions, pricing, inventory and publication.
- Manage services, service descriptions, enquiries, quotes, appointments and jobs.
- Manage vehicle inventory and enquiries for AUTOS.
- Manage STRUCTURAL projects, proposals and customer updates.
- Receive/process orders; view customer and order information; manage fulfilment and delivery.
- View payment and refund records; never expose secret gateway credentials.
- Manage customer accounts, enquiries, live chat, WhatsApp routing and notifications.
- Analytics and reports by company and group.
- Audit logs for sensitive actions, permission changes, financial adjustments and content changes.

## 8. CRM, live support and communication

No Zara.
- Customer relationship management for leads, enquiries, customer profiles, communication history, follow-ups, tasks, notes and assigned staff.
- Real two-way live support chat on public business environments and in the customer portal.
- Route chats by originating company; allow authorised staff assignment, transfer, escalation, resolution and history.
- Support agents see only customer/order details their role permits.
- WhatsApp integration as a customer contact channel, with clear business routing. Automated WhatsApp messaging only where the selected provider, templates, consent and costs are approved.
- Business-specific enquiry forms and contact channels.
- Notifications for registration/account security, enquiry acknowledgement, quote updates, appointments, order/payment/delivery progress, project updates and support replies.
- Channels (in-app, email, SMS, WhatsApp, push) are configurable and cost/consent dependent.

## 9. Mobile applications

One customer mobile application for Android and one for iOS, connected to the same backend, customer identity, catalogues, carts, orders, service workflows, support and notifications. The app must let customers access all five divisions without installing five separate apps.

Plan a shared API and reusable design system. Assess cross-platform development to reduce maintenance. Include secure token storage, deep links, push notifications, app versioning, accessibility and store submission requirements. App store accounts, developer fees and paid services require separate approval.

## 10. Infrastructure, security and operations

- Backend API with clear modular boundaries and documented contracts.
- Relational database with company-scoped data ownership and migrations.
- Secure media/document storage for products, vehicles, portfolios and project files.
- Authentication, role-based access control, company scoping, rate limiting, input validation, secure secrets, encryption in transit, safe file upload, audit logs and backup/restore procedures.
- Monitoring, structured logs, error reporting, health checks and alerting.
- Hosting for web, API, database, storage and background jobs; user will pay for hosting after provider/plan comparison and approval.
- Domain/DNS/TLS configuration and deployment environments (development, staging, production).
- Ten organisational email accounts for one year are a desired benefit, subject to provider/plan approval; do not imply included until purchased/confirmed.
- SEO: technical SEO, metadata, semantic structure, sitemap, robots, canonical URLs, structured data where relevant, Search Console/Google indexing setup and per-business discoverability.
- Analytics: privacy-conscious traffic, engagement, conversion and business-level reporting with consent/configuration where required.
- WhatsApp integration and customer enquiry forms.
- One year complimentary maintenance is a target service arrangement to define: minor corrections, routine updates, technical support, response expectations and exclusions must be agreed before representing as guaranteed.
- Data protection, privacy policy, terms, cookie/analytics disclosure, retention and customer consent must be addressed.

## 11. Architecture and implementation principles

- Start with discovery, data model, domain boundaries, user journeys, permissions matrix, API contracts and infrastructure plan.
- Use one coherent backend/database with strict company-level data isolation and shared identity.
- Make company_id scoping explicit in every relevant query and mutation; enforce with server-side authorization and consider database row-level security.
- Avoid a giant generic workflow table. Model products/orders separately from service requests/projects/vehicle enquiries, with shared customer, communication, payment and audit primitives.
- Use transactions for checkout/order creation and idempotency for payment webhooks.
- Use stable identifiers, explicit business slugs and server-validated company selection.
- Design carts as customer_id + company_id scoped records, not one mutable global cart in frontend state.
- Treat frontend as untrusted; prices, totals, permissions, stock and payment states are verified on server.
- Build reusable modules, automated tests, migrations, documented environment variables and rollback strategy.
- Preserve the approved public website design while connecting its business links to the new environments.
- Do not silently invent missing operational details; request management confirmation for business policies, service catalogue, prices, delivery regions and vehicle/project data.

## 12. Phased delivery and acceptance gates

### Phase 0 — Audit and specification
Inventory the existing repository, preserve the approved website design/assets, document current defects, confirm actual business policies, map user journeys, roles, data entities and hosting/payment choices. Mark legacy customer portal/backend as replaceable, not trusted foundation.

### Phase 1 — Foundation
New architecture, database schema/migrations, authentication, company isolation, authorization, API contracts, media storage, logging, backups and staging environment.

### Phase 2 — Five business environments
Public business pages and dedicated workspaces; product/service/vehicle/project models and management tools appropriate to each division.

### Phase 3 — Customer platform
Unified customer account, individual business carts, cart review, checkout, orders, service/project workflows, vehicle enquiries and customer portal.

### Phase 4 — Group administration and CRM
Group and company dashboards, role permissions, staff management, enquiries, support chat, follow-ups, communications, notifications and reports.

### Phase 5 — Payments and external integrations
Payment gateway sandbox, verified webhooks, WhatsApp, organisational email, analytics, SEO and delivery integrations as agreed.

### Phase 6 — Mobile apps
Android and iOS app connected to the same production-ready APIs.

### Phase 7 — Quality assurance and deployment
Automated unit/integration/end-to-end tests, security checks, performance and accessibility checks, backup/restore test, payment sandbox test, cross-business switching/cart regression test, staging acceptance and documented production deployment. No production deployment before user approval.

## 13. Minimum acceptance tests

1. Customer can register/login and access one account across all five businesses.
2. From the group website, each business card opens the correct dedicated business environment.
3. Each business displays only its own catalogue/services/vehicles/projects.
4. Switching repeatedly between all five businesses never causes a server error.
5. Add items to Creation cart, switch to Autos and back: Creation cart remains intact and Autos cart remains independent.
6. Cart quantity, removal, subtotal and total recalculate correctly; stale price/stock is rejected at checkout.
7. A checkout creates an order for the correct company with correct line snapshots and customer-visible reference.
8. Customer can see all orders, grouped by business, with accurate status and payment state.
9. Service enquiries, quotations, appointments and project requests are not incorrectly treated as product orders.
10. Autos vehicle enquiry/inspection flow works independently from product cart.
11. Structural project enquiry/quotation flow works independently from retail checkout.
12. Staff cannot access another company's data without explicit group-level permission.
13. Payment status changes only after verified backend confirmation/webhook.
14. Live support conversations route to the correct business and respect staff permissions.
15. Notifications and email/WhatsApp channels report delivery/failure accurately.
16. Mobile layouts work on common iOS and Android screen sizes.
17. Database backup can be restored and deployment can be rolled back.

## 14. Project governance

Maintain a visible implementation checklist and decision log. Every feature should be marked as planned, in progress, implemented, tested or blocked. Distinguish free capabilities from recurring/transactional costs. Ask the user before spending money, changing the approved public design, activating production payments or deploying.

## 15. Confirmed customer journey decisions (28 November 2026)

These decisions take precedence over any earlier generic portal assumptions in this brief.

### Homepage is the entry point
- Preserve the existing approved group homepage exactly in its branding, layout, identity and visual design.
- The five existing business introduction sections/cards, including their pictures and introductory text, are the primary entry points. Clicking the picture, card or its call-to-action opens that specific business environment.
- Do not make customers sign in just to enter a business, browse offerings, place an order or track an order.

### Product orders
- Product-selling businesses take orders directly on their business website environment.
- Customers can browse products, open product details, add items to a business-specific cart, inspect and edit the cart, then proceed to checkout.
- Checkout captures contact and delivery information and uses the approved payment gateway when enabled.
- Customers receive a unique order reference and a secure tracking credential/link.
- Customers can track an order without signing in, using the order reference plus a separate secure verification credential. Public tracking must reveal only customer-safe order progress, never private address/payment data.
- Customers who voluntarily create an account can see all their orders across businesses in one place.
- If customers have shopping or checkout trouble, provide that business's WhatsApp contact and group live support chat.

### Service bookings
- For services that require a discussion, inspection, site visit or quotation before work can be priced, the primary **Book this service** action opens the relevant business's own WhatsApp number immediately.
- Generate a prefilled WhatsApp message identifying the business and selected service, with an optional editable enquiry prompt. Do not force the customer through product checkout or a customer-account sign-in to book.
- The business team takes over the conversation, arranges inspection/consultation, assesses the requirement, prepares the quotation and agrees payment and service arrangements directly with the customer.
- Each company's WhatsApp number is managed in its company settings. Never invent or hard-code unconfirmed numbers.
- Live chat remains a separate group customer-support channel and must route a conversation to the correct business.

### Business-specific commercial models
- YOU & I CREATION: hybrid product shopping and inspection/quotation-led interior services.
- YOU & I MANAGEMENT: service enquiry and engagement workflows.
- SWEEP FEET CLEANING SERVICES: hybrid cleaning-product shopping and cleaning-service booking.
- YOU & I AUTOS: car sales with vehicle listings, vehicle enquiries, inspection/purchase process; do not treat vehicles as generic cart stock without an approved sales policy.
- STRUCTURAL: civil engineering project enquiries, site inspections, quotations/proposals and project progress; do not force these into retail checkout.

### Customer account purpose
- Customer account is optional, not a gate to commerce.
- Its primary purpose is to view order progress/history, service/project activity where linked, and messages/notifications from the group.
- Guest orders and public order tracking are first-class supported journeys.
- If a guest later registers, provide a secure, verified way to associate eligible prior orders with that account. Never attach orders based only on a matching unverified email or phone.

### Required acceptance tests for these decisions
1. From each homepage business picture/card, open the correct business environment.
2. Place a product order as a guest without registering or signing in.
3. Review and edit the cart before checkout; cart contents remain isolated by business.
4. Track a guest order using its order reference and secure tracking credential without signing in.
5. Verify public tracking does not reveal delivery address, full phone, email or payment secrets.
6. Click a service's Book this service action and confirm it opens the correct business WhatsApp with the correct prefilled service message.
7. Confirm no service booking is incorrectly sent to retail checkout.
8. Confirm live support routes product/order problems to the originating business.
9. Confirm optional account views linked orders and messages across businesses without cross-company data leakage.
