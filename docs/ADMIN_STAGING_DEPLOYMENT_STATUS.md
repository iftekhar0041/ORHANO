# Admin Staging Deployment Status

Date: 2026-12-08

## Vercel project

- Project: `orhano-admin-staging`
- Project ID: `prj_aa6JveE6kcAaTMbqgQScBpa4v8ry`
- Repository: `iftekhar0041/ORHANO`
- Source branch: `staging`
- Root directory: `admin`
- Deployment protection: Vercel Authentication / SSO enabled for `all` deployment targets.
- Public custom domain: none attached.
- Latest deployment: `dpl_GaNmo8VVqtBV7n2pKLi2UaWnJR9w`
- Deployment state: `READY`
- Deployment target: `staging`
- Staging URL: `https://orhano-admin-staging-h6eyia3da-orhano-e295.vercel.app/`
- Stable Staging alias: `https://orhano-admin-staging-orhano-e295.vercel.app/`
- Source commit: `2df00e8387cf8570a02d8dd2d184e4327774e167`

## Current Admin Staging capabilities

- Supabase Staging sign-in using the public anon key only.
- Independent auth storage key for the separate deployment origin.
- Authenticated profile role check; only `profiles.role = 'admin'` is accepted.
- Non-admin accounts are signed out and denied the Admin view.
- Read-only overview metrics.
- Read-only Product Management list: latest 100 products, search by name/category/status, with price, review status, active state and stock quantity.
- Read-only Seller Management list: latest 100 seller-role profiles, search by name/status.
- Data cells use DOM `textContent` rather than injecting seller/product text as HTML.
- Product/Seller list UI contains no update/delete/insert operations.

## Security and data checks

- Vercel project read-back confirms SSO protection enabled for all deployment targets.
- Latest deployment reports `READY`, target `staging`, and the expected Git source SHA.
- Supabase Staging RLS inspection confirms Admin SELECT policies on `products` and `profiles` guarded by `is_admin()`.
- No Supabase schema, RLS, data, or Main/Production changes were made.
- The app uses the Supabase public anon key and does not include a service-role credential.
- Anonymous browser access and real Admin/non-admin sign-in have not yet been independently tested in a browser session.
- Product/Seller management is currently read-only; moderation actions and seller application decisions have not been migrated.
- The public app still contains its existing Admin UI until remaining modules are migrated and verified.

## Remaining work

1. Migrate product moderation actions and seller application review with their existing guarded RPC/RLS authorization.
2. Migrate orders, payments/refunds, finance, users, reporting and delivery settings.
3. Run browser tests for anonymous denial, Admin sign-in, non-admin rejection, and each migrated workflow.
4. Remove Admin UI and Admin-only client code from the public app only after successful module parity tests.
5. Re-test Buyer and Seller flows on the public Staging deployment.
