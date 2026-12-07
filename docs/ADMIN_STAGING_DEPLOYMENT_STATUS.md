# Admin Staging Deployment Status

Updated: 2026-12-08

## Separate Vercel project

- Project: `orhano-admin-staging`
- Project ID: `prj_aa6JveE6kcAaTMbqgQScBpa4v8ry`
- Repository: `iftekhar0041/ORHANO`
- Branch: `staging`
- Root directory: `admin`
- SSO protection: enabled for all deployment targets.
- No public custom domain attached.
- Current stable Staging URL: `https://orhano-admin-staging-orhano-e295.vercel.app/`
- Latest deployment ID: `dpl_8vK8fRQZrWDMC3LDfbJg9t5CmxxQ`
- Latest deployment state: `READY`
- Source commit: `5ef79bacce2a52730d649f4843cec96b56d24da0`

## Current separate Admin features

- Supabase Staging sign-in; independent auth storage key.
- Server-backed `profiles.role = 'admin'` check; non-admin accounts are signed out.
- Read-only overview metrics for buyer, seller, product, order, application, payment, report and refund counts.
- Product list (latest 100), search, approve pending product, reactivate suspended/inactive product.
- Product removal rule: check order_items first; products with order history are deactivated (`is_active=false`) and retained; products without order history may be deleted.
- Seller list and search.
- Seller application list via `seller_admin_list_applications`.
- Application details via `seller_admin_get_application`.
- Approve/reject decisions via `seller_admin_decide_application` with optional review note.
- Identity document preview only after audit RPC `seller_admin_log_document_view` succeeds; signed URL expires after 120 seconds.
- Product and seller/application rows are rendered with DOM text nodes / `textContent` for untrusted values in the new management tables.

## Verification performed

- JavaScript syntax check passed for the separate Admin page.
- No duplicate HTML IDs found.
- Source scan confirms product approve/reactivate/remove functions and seller application list/detail/decision/document-audit RPC calls exist.
- Fetched deployed Vercel page returns HTTP 200 to the authorized deployment fetch path and contains the latest feature code.
- Deployed HTML scan confirms no service-role credential string.
- Vercel project read-back confirms SSO protection enabled for all targets.
- Supabase Staging inspection confirms relevant product/profile admin RLS policies and seller Admin RPCs explicitly check `public.is_admin()`.
- Supabase Staging data/schema were inspected read-only; no DB schema, RLS, or data changes were made.

## Not yet verified / remaining

- Anonymous browser denial against every Vercel alias has not been independently tested. The authorized deployment-fetch path is not an anonymous-user test.
- Actual Admin sign-in, non-admin rejection, product approval/reactivation/removal, seller application decision and private ID document preview have not yet been exercised end-to-end in a normal browser session.
- The public `index.html` still contains the old Admin UI and functions. Do not remove them until the separate Admin has feature parity and Buyer/Seller regression tests pass.
- Orders, payments/refunds, finance, user administration, reporting and delivery settings are not yet migrated.
- Main/Production and the existing public Vercel project have not been modified.


## Mandatory full Admin feature parity requirement (user-confirmed 2026-12-08)

The user explicitly requires every feature, function, menu, setting, filter, button, permission check, data workflow and behavior from the legacy Admin Panel to be reproduced in the separate Admin Panel exactly. Nothing may be omitted. Do not remove, hide, disable or replace the old Admin Panel with a simplified implementation until full parity and regression tests pass.

### Legacy Admin functions inventoried from Staging source
`checkAdminAccess`, `renderAdminReports`, `renderAdminReviews`, `renderAdminPayouts`, `adminProductRowHtml`, `renderAdminProducts`, `populateAdminProductSellerFilter`, `showAdminProductDetails`, `adminSellerRowHtml`, `renderAdminSellers`, `adminSellerNamesForOrder`, `adminOrderRowHtml`, `populateAdminOrderYearFilter`, `renderAdminOrders`, `loadAdminOrderHistory`, `populateAdminPaymentStatusFilter`, `loadAdminPaymentSubmissions`, `renderAdminPaymentSubmissions`, `renderAdminPayments`, `renderAdminRefunds`, `loadAdminSellerApplications`, `openAdminSellerReview`, `viewAdminSellerDocument`, `decideAdminSellerApplication`, `loadAdminSellerClosureRequests`, `renderAdminSellerClosures`, `renderAdminSellerApps`, `initAdminSellerApplicationHandlers`, `fetchAdminProducts`, `fetchAdminReports`, `fetchAllAdminOrdersForRevenue`, `loadAdminPaymentSettings`, `saveAdminPaymentSettings`, `renderAdmin`, `loadAdminUsers`, `renderAdminUsers`, `openAdminSettings`, `loadAdminFinance`.

### Legacy Admin sections/features that must all be ported
1. Dashboard metrics: registered users, sellers with listings, total sales/orders, completed/pending/cancelled/refunded orders, AOV, commission rate/platform commission/seller earnings, commission holds, sales trend (Today/7 Days/30 Days/All Time), top sellers and top products.
2. Products: product list/details, seller filter, review filter, pending approval, reported status, all existing actions, safe removal preserving order history.
3. Sellers: full seller list/details/search and filters; seller applications list/detail, identity-document audit viewing, approve/reject and notes; seller closure requests and decisions.
4. Users: all users list/search/details/actions and existing role/status safeguards.
5. Orders: recent orders, search, status/year/month/date filters, page size/pagination/clear filters, archive visibility, all order actions, order history, removed-from-admin-list and restore, permanently deleted audit view. Preserve the existing rule that only eligible Pending/Processing orders with active stock hold may be archived; only Cancelled/Archived orders may be permanently deleted.
6. Payments: payment submissions and reviews; bKash/Nagad/Rocket/Card/COD enable/disable settings, merchant numbers and buyer instructions; manual payment verification/reference workflow. Never falsely mark a payout/payment transferred without actual proof.
7. Refunds/returns: request queue, search, status filters, review/approve/reject/process actions and notes; consistency with stock/order/payment history.
8. Finance: editable commission rate/policy, delivered-order eligibility, hold duration, commission ledger, early hold release with reason, seller earnings, payout requests/history, processing/paid/reject actions and notes, reversal/failure reconciliation. Paid only after real transfer proof.
9. Reviews/reports: recent reviews, rating/search filters and moderation; product reports with Open/Resolved/All filters, details and resolution.
10. Delivery management: courier partners and connection checks; Bangladesh delivery zones (Division/District/Upazila/Custom/National); weight-based rates, courier/pickup/destination selection, COD percentage, editable baseline/Pathao rate, apply rates to all districts, >2kg bands.
11. Settings/utilities: all Admin settings and persistence, refresh controls, confirmations, messages, loading/error/empty states, maintenance/admin shortcuts.

### Parity completion protocol
For each module, map the old UI, event handlers, functions, RPCs, RLS dependencies and messages; port all behavior; deploy only to separate Admin Staging; perform syntax and real browser tests with Admin and non-admin accounts; run Buyer/Seller regression tests; mark complete only after the full workflow passes. Preserve the old Admin code until every module is PASS and user accepts parity.

This inventory is a migration acceptance checklist, not a claim that these modules are already implemented. Main/Production and existing database schema/RLS remain unchanged.


## Reviews and Product Reports migration — source committed, deployment pending

- Legacy Staging source was inspected before implementation. Existing behavior mapped:
  - Reviews: latest 30; search by product/buyer; rating filter 1–5; Remove action deletes the review row; refresh of Admin data and product review panel after deletion.
  - Product reports: all statuses; search by product/reporter; Open / Resolved / All filter; Resolve action records `status='resolved'` and `resolved_at`.
  - Reported-product removal first checks `order_items`; if order history exists, set `products.is_active=false`; otherwise delete product; only then resolve the report. If history lookup fails, do not remove the product.
- Separate Admin app now contains Reviews and Product Reports panels with those filters and actions, loading/error/empty states, and explicit refresh controls.
- Review/report text is rendered with DOM text nodes / `textContent`.
- Supabase Staging schema and policies were inspected read-only. Existing Admin SELECT/UPDATE/DELETE policies for reports use `is_admin()`; product Admin update/delete policies use `is_admin()`; review delete policy allows the buyer or an Admin profile.
- Source JavaScript syntax check passed; duplicate HTML IDs check passed; source checks confirmed both modules, query fields, delete/resolve actions, and order-history guard. No service-role credential is present.
- Source commit: `15a0f37e0f9cd9f17eac281a5da915d584b5dbf7`.
- Deployment creation was blocked by Vercel team plan API quota: `api-deployments-free-per-day`, retry after 24 hours. Therefore the live Admin URL is still serving the previous deployment until a new deployment is created. No project settings or billing/plan settings were changed.
- Browser E2E for review deletion, report resolution, and reported-product removal is still pending. Do not mark those runtime workflows PASS yet.
