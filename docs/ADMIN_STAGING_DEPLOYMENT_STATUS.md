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
