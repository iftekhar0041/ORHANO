# ORHANO Seller Centre — Admin Staging Gateway

This directory is the isolated starting point for the Admin application.

## Current state

- Standalone Admin entry point: `admin/index.html`.
- Uses the ORHANO Staging Supabase project and its public anon key only.
- Uses a distinct browser auth storage key (`orhano-admin-auth-session`) because the Admin deployment will have a different origin from the public storefront.
- Verifies the authenticated user's `profiles.role` is exactly `admin`; all other accounts are signed out.
- No service-role key, database secret, or privileged credential is included.
- The shell intentionally contains no Admin data-management UI yet. Existing Admin modules remain in the monolithic storefront until each module and its dependencies are migrated and tested.

## Deployment requirements — NOT YET CONFIGURED

Create a separate Vercel project linked to this repository with root directory `admin`, connected only to the `staging` branch. Apply Vercel Authentication / SSO protection to **all** deployment targets (`deploymentType: all`). Do not attach a public custom domain. Confirm anonymous requests to every deployment URL are blocked before sharing the URL.

Do not create a project from the repository's production branch. Do not change the existing public `orhano` project.

## Security notes

- This browser-side role check is a user-experience gate, not the authorization boundary.
- Every privileged database operation must continue to enforce authorization using Supabase RLS, guarded RPCs, or protected Edge Functions.
- Never expose a Supabase service-role key in this app.
- A separate deployment origin does not share the public app's localStorage session; Admin users sign in separately.
- Admin modules must be migrated in small groups with build/static checks and workflow tests before removing any Admin code from the public storefront.
