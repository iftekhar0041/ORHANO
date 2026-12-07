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
- Latest deployment: `dpl_3AwgTdw6f6GVVHjvZZHsLpRTQ1TF`
- Deployment state: `READY`
- Deployment target: `staging`
- Staging URL: `https://orhano-admin-staging-qrupl7bz1-orhano-e295.vercel.app/`
- Git branch: `staging`
- Source commit: `6a9260fecbd117cbd8558b61b25aa05be84ec42b`

## Current application capability

The separate Admin app currently includes:
- Supabase Staging sign-in using the public anon key only.
- Independent auth storage key for the separate deployment origin.
- Server-backed profile role verification; only `profiles.role = 'admin'` is accepted.
- Non-admin accounts are signed out and denied the Admin view.
- A read-only Staging overview with counts for buyers, sellers, products, orders, pending seller applications, pending payment submissions, open product reports, and pending refunds.
- Refresh action for dashboard metrics.
- No service-role key or privileged credential is included in browser code.

## Verification

- Vercel project read-back confirms SSO protection enabled for all deployment targets.
- Latest deployment reports `READY` and `target=staging`.
- Source SHA and branch match the intended Staging commit.
- Supabase Staging schema was inspected read-only to verify the dashboard tables and fields exist.
- No schema, RLS, data, or Main/Production changes were made.
- Anonymous browser access and real Admin/non-admin sign-in have not yet been independently tested in a browser session. Do not treat this as a completed access-control test.
- The Admin management workflows are not yet fully migrated.
- The public app still contains its existing Admin UI until the remaining modules are migrated and verified.

## Remaining work

1. Migrate Admin management modules incrementally (products, sellers, orders, payments/refunds, finance, users, reporting, delivery settings).
2. Preserve existing RLS / guarded RPC / Edge Function authorization.
3. Run browser tests for anonymous denial, Admin sign-in, non-admin rejection, and each migrated workflow.
4. Remove Admin UI and Admin-only client code from the public app only after successful module parity tests.
5. Re-test Buyer and Seller flows on the public Staging deployment.
