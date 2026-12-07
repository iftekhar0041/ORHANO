# ORHANO Seller Centre — Admin Separation Audit

Date: 2026-12-08  
Scope: `staging` branch only. Main/Production and Supabase data/schema are out of scope.

## Baseline

- Repository: `iftekhar0041/ORHANO`
- Branch: `staging`
- Audited commit: `69a2d59c9a3e523a1e17a11fb9ffc6792c4b1c5c`
- Entry point: root `index.html` (~814,803 characters)
- Vercel project: existing public project `orhano`; do not change its current deployment/protection while extracting the Admin app.

## Findings

The current website is a single large HTML document with six script elements (two external script tags and four inline script blocks). The inline blocks contain approximately 539 KB of JavaScript.

Admin functionality is not isolated:
- 76 HTML IDs contain `admin` / `Admin`.
- 38 function declarations contain `admin` / `Admin`.
- 36 of those functions are in the main inline script; two are in the upgrade script.
- The Bangladesh delivery-management script contains 26 Admin references; the seller pickup-management script contains four.
- Admin markup begins before Supabase client initialization, while shared client initialization and core navigation are later in the same document.
- `showView()`, `init()`, shared authentication/session handling, shared Supabase client state, and Seller/Buyer flows are interwoven with Admin entry points.

Therefore, deleting Admin markup or hiding the Admin navigation alone is not a security boundary and may break shared Seller/Buyer functionality. A public deployment must not contain the Admin interface or Admin-only client code after separation.

## Required target architecture

1. Keep the public Buyer/Seller application as the public deployment.
2. Extract Admin into a separate application entry point under an isolated directory (planned: `admin/`).
3. Reuse only explicitly reviewed shared modules; do not copy the whole monolithic page into the Admin app.
4. Protect the Admin Vercel project across all deployment URLs (including preview and production deployment URLs), and ensure no public custom domain is attached to it.
5. Keep Supabase RLS and server-side/RPC authorization as the actual data-security boundary. Frontend separation and Vercel protection are additional layers, not substitutes.
6. Public app must not ship Admin HTML, Admin-only JS, or Admin route entry points.
7. Preserve existing Buyer/Seller behavior and all other country code/data.

## Safe extraction sequence

- Map Admin UI handlers to their shared dependencies (auth, Supabase client, shared formatters, order/product/seller models, and navigation).
- Move Admin-only UI and logic into the isolated Admin app without changing database schema, RLS, or existing RPC behavior.
- Build and statically inspect both apps; verify the public bundle has no Admin UI/entry points.
- Create a separate Vercel Staging project for the Admin directory and enable Vercel Authentication for every deployment target.
- Test anonymous access to Admin deployment URLs (must be blocked), authorized Admin sign-in and core workflows, and Buyer/Seller journeys on the public staging deployment.
- Only after successful tests, remove the old Admin frontend from the public app and publish the final separate Staging URLs.

## Security invariants

- Never rely on hiding a button, a route name, or client-side role checks to protect Admin data.
- Every privileged database operation must continue to enforce admin authorization in Supabase.
- Do not weaken RLS, add public Admin access, expose service-role credentials, or embed secrets in browser code.
- Do not modify the Main branch, Production deployment, or Supabase schema/data as part of this task.

## Current status

Audit recorded. No application code, Vercel project settings, domains, deployments, or Supabase policies were changed by this audit. Admin separation and public-bundle removal are not yet complete.
