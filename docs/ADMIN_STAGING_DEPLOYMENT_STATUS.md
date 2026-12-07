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
- Latest deployment: `dpl_A3yoHGZuMNZkZjgekEE3JeG2LR8f`
- Deployment state: `READY`
- Deployment URL: `https://orhano-admin-staging-oao99d27k-orhano-e295.vercel.app/`
- Aliases: `orhano-admin-staging.vercel.app`, `orhano-admin-staging-orhano-e295.vercel.app`, `orhano-admin-staging-git-staging-orhano-e295.vercel.app`
- Source commit: `41965fe0a1e82548b91a7da3d81b5ad46b0dbc00`

## Important deployment detail

Vercel reported this deployment's target as `production` within the newly created, isolated `orhano-admin-staging` project, even though its Git source ref is `staging`. This does not modify the existing public `orhano` project or the repository's Main branch. The new project's SSO protection applies to every deployment target, and no public custom domain is attached.

## Current application capability

The deployment currently serves the standalone Admin authentication gateway only. It verifies `profiles.role = 'admin'` in the ORHANO Staging Supabase project. The Admin dashboard and management workflows have not yet been migrated; the gateway is not a completed Admin Panel.

## Verification limits

- Vercel project configuration was read back and confirms SSO protection enabled for all deployment targets.
- Deployment is READY.
- Anonymous browser access has not yet been independently exercised; do not claim a browser-level denial test.
- Admin login and non-admin rejection have not yet been exercised end-to-end.
- Public app still contains its original Admin UI until module migration and public-bundle cleanup are completed.

## Next steps

1. Migrate Admin features with reviewed shared dependencies, starting with the dashboard.
2. Test role gating and feature workflows against Staging.
3. Remove Admin UI and Admin-only client code from the public app only after migration is complete.
4. Re-test Buyer/Seller flows and anonymous access to all Admin deployment URLs.
