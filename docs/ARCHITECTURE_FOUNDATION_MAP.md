# ORHANO Seller Centre — Architecture Foundation Map

Audit date: 2026-12-15  
Repository: `iftekhar0041/ORHANO`  
Branch: `staging` only  
Source: current Staging repository and Supabase project `ORHANO Staging` (`nddcdquamdqfjmuoflim`)

## 1. Scope and safety

This is a read-only architecture inventory. No application behavior, Vercel settings, database schema, table data, foreign keys, RLS policies, triggers, or secrets were changed. Main/Production was not modified.

## 2. Current repository shape

The Staging repository currently contains:
- `index.html` — the public Buyer/Seller/Admin single-page application and its styles/logic (about 1.36 MB).
- `api/` — three Vercel serverless endpoints: `homepage-seo.js`, `product.js`, and `sitemap.js`.
- `seo-admin.js` — browser-side SEO management UI.
- `supabase/migrations/` — four checked-in SQL migration files in this branch snapshot.
- `supabase/functions/` — one checked-in function directory (`delete-account`).
- `docs/` — existing Admin extraction and deployment notes.
- `admin/` — currently contains only `README.md`; **there is no `admin/index.html` or standalone Admin app source in the current Staging tree**.

Important discrepancy: older Admin deployment notes describe a separate Admin entry point and feature deployment, but the current repository's `admin/` directory has only a README. Treat those older deployment notes as historical/stale until reconciled with the current branch and live Vercel project. Do not remove or replace the legacy Admin interface based on those notes.

## 3. Frontend application architecture

The public app is still a monolithic HTML/SPA:
- One main HTML entry point with multiple inline scripts and a number of feature-specific injected scripts.
- Approximately 369 function declarations (364 unique names) were found in `index.html`.
- Shared runtime state: `state`, `authState`, `sb`, DOM helpers `$` / `$$`, navigation functions, and common formatters.
- The Supabase browser client is initialized once and exposed as `window.sb`; feature scripts depend on this shared global.
- Seller workspace, Admin UI, Buyer UI, and shared navigation/event delegation are interwoven. Admin code is not an independent app simply because its navigation is hidden or its URL is gated.

### Functional domains found in the current source

1. Buyer storefront: home, categories, browse/search/filter, product detail, public seller shop.
2. Buyer account: authentication, Google/Facebook OAuth and SMS entry points, profile/account, addresses, account deletion.
3. Buyer engagement: cart, wishlist, followed shops, chat, conversation attachments, reviews and seller replies.
4. Checkout: shipping-address selection, delivery quote, payment-method selection, order placement, coupon flow.
5. Orders and after-sales: buyer order states, seller order management, payment submissions, refunds/returns.
6. Seller Centre: seller application, dashboard, products/inventory, orders/dispatch, finance/payouts, reviews, gallery/profile, business verification.
7. Admin: dashboard/analytics, products, sellers/applications, users, orders, payments, refunds, finance, reports/reviews, delivery, procurement, campaign/catalog/settings and other sidebar modules.
8. Shared platform services: Supabase auth/session, database access, delivery/courier integration, SEO metadata, currency rates, CAPTCHA, realtime chat.

### Main coupling risk

Feature scripts rely on shared globals and the monolithic document's event delegation. Splitting or deleting sections by string matching, hiding navigation, or moving markup without replacing dependencies can break unrelated Buyer/Seller flows. Extraction must happen module-by-module with explicit interfaces and regression tests.

## 4. Supabase client and API boundary

- Staging frontend client URL points to `https://nddcdquamdqfjmuoflim.supabase.co`, matching the `ORHANO Staging` project.
- The browser client uses the public anon key, persistent localStorage session, automatic token refresh, URL session detection, and storage key `orhano-auth-session`.
- No service-role/secret-key marker was found in the main browser HTML.
- The public anon key is expected to be browser-visible; its safety depends on correctly enforced RLS and least-privilege grants.
- `api/product.js` uses the public anon key to read approved/active product metadata for crawler responses.
- `api/homepage-seo.js` reads SEO configuration with `SUPABASE_SERVICE_ROLE_KEY` from a server environment variable. This is server-side code; the key must remain exclusively in Vercel server environment variables and must never be copied into browser HTML.
- `vercel.json` rewrites homepage to `/api/homepage-seo`, product URLs to `/api/product`, and seller routes to the SPA.

## 5. Supabase Staging inventory

Project status: `ACTIVE_HEALTHY`; Postgres 17.11.0.003; region `ap-southeast-1`.

Read-only inventory found 46 public tables. All 46 currently report RLS enabled.

Main table groups:
- Identity and customer: `profiles`, `addresses`, `seller_applications`, `seller_documents`, `seller_document_view_audit`, `seller_closure_requests`.
- Catalogue and engagement: `products`, `reviews`, `review_replies`, `product_reports`, `product_report_archive`, `wishlist_items`, `followed_sellers`, `cart_items`.
- Orders and payments: `orders`, `order_items`, `payment_submissions`, `refund_requests`, `coupon_redemptions`.
- Seller finance: `commission_entries`, `seller_payouts`, `seller_payout_methods`, `seller_payment_settings`, `seller_cod_settings`, `finance_audit_log`.
- Delivery: `courier_partners`, `delivery_zones`, `delivery_rate_cards`, `shipments`, `shipment_items`, `shipment_tracking_events`, `seller_pickup_addresses`.
- Messaging: `conversations`, `messages`.
- Admin/order audit: `order_deletion_audit`, `admin_hidden_orders`, `seller_hidden_orders`, `platform_settings`.
- Procurement: `procurement_vendors`, `procurement_warehouses`, `procurement_purchase_orders`, `procurement_grns`, `procurement_returns`, `procurement_damage_entries`, `procurement_vendor_settlements`, `procurement_vendor_payments`.
- Seller registry: `sellers`.

The hosted Staging database reports a larger migration history than the four SQL files currently checked into `supabase/migrations/`. Migration-history reconciliation is therefore a separate follow-up; do not run a schema sync or migration as part of this read-only map.

### Hosted Edge Functions

Six active functions were returned:
- `delete-account` — JWT verification enabled.
- `pathao-courier` — JWT verification enabled.
- `public-storefront-promos` — JWT verification disabled (public endpoint; review its request validation and returned data as a separate security check).
- `admin-custom-sms` — JWT verification enabled.
- `admin-support-inbox` — JWT verification enabled.
- `admin-users` — JWT verification enabled.

The repository currently checks in only `supabase/functions/delete-account`; the other hosted functions are not represented in the current repository function tree. Their source/deployment ownership needs reconciliation before any refactor.

## 6. Security and architecture findings (read-only)

Supabase security checks returned:
- Two critical `SECURITY DEFINER` view findings: `public_profiles` and `public_seller_payment_settings`.
- Leaked-password protection is disabled in Auth.
- 26 `SECURITY DEFINER` functions are executable by the `authenticated` database role.

A spot-check of privileged RPCs showed explicit `auth.uid()` / `public.is_admin()` checks in sampled Admin functions; buyer checkout and delivery quote functions also check that a user is authenticated. This is not a complete review of all 26 functions. The linter finding alone does not prove each RPC is exploitable, but every exposed function and both views require a complete authorization/data-exposure review before the security phase is marked complete.

The two views use `security_barrier=true`; that option is not the same as `security_invoker=true`. Their current definitions expose public profile fields for review authors/approved sellers and enabled seller payment methods. Confirm intended public fields and access behavior before changing either view.

Supabase documentation's current security guidance requires frontend access to use a publishable/anon key with RLS and least-privilege grants, and prohibits exposing service-role/secret keys in browser code. The current public client follows the key-type boundary; the RLS/function/view audit remains open.

## 7. Architecture Foundation status

**Completed in this step**
- Current Staging repository structure inventoried.
- Buyer/Seller/Admin feature domains and shared runtime coupling mapped.
- Browser Supabase client and Vercel API boundaries identified.
- Supabase Staging project health, public table/RLS inventory, migration history, and hosted Edge Function inventory read.
- Security advisor findings captured without making changes.

**Open before Architecture Foundation can be signed off**
1. Reconcile the stale Admin separation documentation with the current `admin/` directory and actual Vercel deployment state.
2. Reconcile hosted Edge Function sources with the repository so deployments are reproducible.
3. Complete authorization review of all 26 authenticated-callable SECURITY DEFINER functions and both SECURITY DEFINER views.
4. Verify the exact checkout/payment call chain and its database RPC dependencies before changing Buyer Checkout & Payment.
5. Reconcile checked-in migrations with hosted migration history without applying or modifying any migration.

## 8. Next roadmap action

After the architecture gaps above are resolved, proceed to the next incomplete functional roadmap task: Buyer Checkout & Payment end-to-end validation and root-cause fixes. Keep COD and manual bKash/Nagad transaction verification distinct; do not mark an online payment as paid without Admin verification. No database schema, FK, RLS, trigger, or Main/Production changes are authorized by this document.
