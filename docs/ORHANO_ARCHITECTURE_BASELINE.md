# ORHANO Seller Centre — Architecture Baseline

Date: 2026-12-15
Scope: staging branch and ORHANO Staging Supabase project only.
Repository: iftekhar0041/ORHANO
Current staging branch URL: https://orhano-git-staging-orhano-e295.vercel.app/
Current branch head inspected: 3844c1695522479187dcab1e3e98d894b4da19be

## 1. Executive finding

The public storefront is still a monolithic single-page application in root index.html (about 1.36 MB). It combines Buyer, Seller, Admin, shared authentication, navigation, and many feature modules. The current code has 369 function declarations (364 unique names) and 21 separately identified inline feature scripts, in addition to the main inline application script and external libraries. It is not yet a modular frontend architecture.

The Admin extraction work is only partially complete. A separate Admin staging gateway exists, but the public index.html still includes legacy Admin markup and behavior. The Admin parity checklist in ADMIN_STAGING_DEPLOYMENT_STATUS.md remains the acceptance contract; the legacy Admin must not be removed before full feature parity and Buyer/Seller regression tests.

## 2. Frontend and runtime map

### Public application entry
- Root index.html: single HTML entry for storefront, Buyer account, Seller Centre, legacy Admin panel, shared navigation, and application runtime.
- External browser dependencies: Supabase JS v2 CDN, Cloudflare Turnstile browser script, and /seo-admin.js.
- Main Supabase client is created in index.html and exposed as window.sb; window.ORHANO_APP_READY is set after initialization.
- Shared browser state and helpers include authState, state, $, $$, money(), toast(), showView(), and goto().
- Supabase Auth persists in localStorage under storage key orhano-auth-session.

### Buyer modules identified in source
- Catalogue/product loading and product cards/details.
- Categories, home lists, shop browsing, search and image search.
- Cart, quantity changes, delivery quote refresh, cart database sync.
- Wishlist and followed shops.
- Address book and checkout.
- Payment-method selection, order placement, order status/history and returns.
- Product reviews, review images and seller replies.
- Buyer/seller conversations, messages, attachments and realtime chat.
- Authentication, Google/Facebook OAuth, phone OTP, password recovery, CAPTCHA and account deletion.

### Seller modules identified in source
- Seller application submission and seller status.
- Seller workspace/dashboard, orders and product management.
- Seller product editor and inventory fields.
- Seller finance, payout methods/claims and settlement views.
- Seller pickup address and delivery/dispatch/tracking workflows.
- Seller profile/business information and account closure.
- Seller workspace currently depends on the shared app DOM, shared Supabase client, shared state/helpers, and document-level navigation/event behavior.

### Admin modules identified in source
- Admin access gate and dashboard/metrics.
- Product moderation, sellers and seller applications.
- Orders, order history/archive and payment reconciliation.
- Payment settings, manual payment submissions and refunds.
- Finance, commission holds, payout requests and audit history.
- Users, reports, reviews and delivery management.
- Sidebar, drawer, mobile navigation, settings, reports, campaign, finance, customization, catalog, automation, call-centre and procurement navigation modules.
- The legacy Admin is still interwoven with the public entry point and shared globals.

## 3. API and deployment files

- api/product.js: server-side product metadata/crawler response. Reads index.html and queries approved, active products through the Staging Supabase REST API using the public anon key.
- api/homepage-seo.js: server-side homepage SEO metadata. Reads SEO configuration from platform_settings using SUPABASE_SERVICE_ROLE_KEY from the server environment. This privileged key must remain server-only.
- api/sitemap.js: sitemap endpoint.
- seo-admin.js: Admin SEO interface loaded as a separate browser script.
- vercel.json: rewrites / to api/homepage-seo, /seller routes to index.html, /product/:id to api/product, and product fallback routes to index.html.
- Staging public frontend URL and SEO SITE_URL constants are currently hard-coded in API files; verify all environment-specific URLs before any production release.
- The public frontend source currently contains a direct Supabase URL and public anon key. No service-role or sb_secret marker was found in index.html during this source scan. Public anon/publishable keys are not secrets; RLS and least-privilege grants remain the security boundary.

## 4. Supabase Staging connection and data inventory

Project: ORHANO Staging
Project ref: nddcdquamdqfjmuoflim
Region: ap-southeast-1
Status at audit: ACTIVE_HEALTHY
Database engine: PostgreSQL 17

Read-only table inventory found 44 public tables; all 44 report RLS enabled. The tables cover profiles, products, orders/order_items, addresses/cart/wishlist, conversations/messages, reviews, seller applications/documents, seller finance/payouts/refunds, audit logs, payment submissions, delivery zones/rates/shipments/tracking, seller payment/COD settings, and procurement.

Active Edge Functions observed:
- delete-account (JWT required)
- pathao-courier (JWT required)
- public-storefront-promos (JWT not required; public endpoint by design must be reviewed for safe output)
- admin-custom-sms (JWT required)
- admin-support-inbox (JWT required)
- admin-users (JWT required)

The migration history is present through 2026-12-15 and includes checkout/delivery, finance, payments, reviews, seller COD/payment settings, procurement, and product inventory work. This audit did not alter migrations or schema.

## 5. Security and architecture findings requiring follow-up

### A. Staging build connects to Staging Supabase
The inspected index.html explicitly sets SUPABASE_URL to nddcdquamdqfjmuoflim.supabase.co, matching the ORHANO Staging project. Its comments still say "direct production connection"; that comment is stale and must not be used to infer the actual target. A future environment configuration should make the target explicit and prevent accidental production connections.

### B. Security Advisor findings — read-only review only
Supabase security checks reported:
- Two public views flagged as SECURITY DEFINER: public_profiles and public_seller_payment_settings.
- Leaked-password protection is disabled.
- 26 SECURITY DEFINER functions are executable by authenticated users according to the advisor.

A read-only inspection of the two views showed security_barrier=true and the intended output filters/aggregation. That does not resolve the SECURITY DEFINER advisor finding. Sample SECURITY DEFINER RPCs inspected include Admin-only finance/payment functions, checkout/delivery functions, and seller-application Admin functions. Some inspected functions explicitly check is_admin() or auth.uid(); the advisor finding alone does not prove an authorization bypass. Every flagged function and view needs a complete privilege, ownership, and predicate review before any remediation.

No changes to RLS, grants, views, functions, triggers, or schema were made. Do not bulk revoke EXECUTE or alter SECURITY DEFINER as a blanket fix; checkout and other legitimate authenticated workflows may depend on them.

### C. Separate Admin app is not yet full parity
Existing docs confirm the Admin app is a staging gateway with some product/seller/application/review/report functionality, but full legacy feature parity and end-to-end browser verification remain incomplete. The public monolith must retain legacy Admin code until parity and regression acceptance are achieved.

### D. Seller mobile navigation
Recent Seller mobile menu changes have deployed to Staging, but user reports the UI still does not behave as expected. Treat this as unresolved; do not mark it PASS based solely on a READY deployment.

## 6. Safe architecture target

1. Public storefront: Buyer and Seller experience only.
2. Separate Admin application: isolated entry point, own deployment protection, explicit shared auth/data contract, full legacy parity before cutover.
3. Shared service contracts: typed API/RPC interfaces and explicit modules for auth, catalogue, cart/checkout, orders, seller operations, delivery, payments, finance and messaging.
4. Backend security: RLS and guarded RPC/Edge Function authorization remain authoritative. No service-role key in browser code.
5. Environment separation: explicit Staging and Production configuration; staging build must never accidentally use Production.
6. Incremental migration: move one module at a time, run syntax/static checks, deploy to Staging, test the real workflow, then run Buyer/Seller regression tests.
7. No database schema/RLS/trigger changes without explicit user approval.

## 7. Next roadmap work order

The next task is not a visual redesign. It is to resolve the environment-configuration risk and create an explicit, verifiable Staging/Production boundary, without changing Main/Production or any database object. Before changing runtime code, inspect every Supabase URL/key reference in index.html, API files, and Admin entry points; identify each deployment target and verify that Staging uses only the Staging project. Then implement the smallest Staging-only configuration improvement and test Buyer login, Seller login, catalogue loading, cart/checkout quote, and Seller workspace initialization.

After the environment boundary is verified, continue the modularization roadmap in small steps: shared auth contract, Buyer/Seller service boundaries, then Admin parity migration. Separately schedule a security review of the two flagged views, 26 functions, and leaked-password protection setting; no security setting or database object is to be changed without the required approval.

## 8. Audit limitations

- Source inspection and read-only Supabase inventory/advisor checks were performed.
- No full browser E2E test was performed in this audit.
- No database rows were changed.
- No schema, RLS, grant, view, function, or trigger was changed.
- No Main/Production source, deployment, or settings were changed.
- Deployment READY only confirms Vercel build/deployment status; it does not prove the Seller mobile menu or application workflows work on a real device.
