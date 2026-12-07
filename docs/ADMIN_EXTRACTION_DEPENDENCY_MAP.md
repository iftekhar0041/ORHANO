# Admin Extraction Dependency Map

Date: 2026-12-08  
Source: `index.html` at staging commit `69a2d59c9a3e523a1e17a11fb9ffc6792c4b1c5c`

## Confirmed coupling points

### Shared navigation and route gate

- `getPortalViewFromPath()` maps `/admin` to `admin-gate`, `/seller` to `seller`, and `/buyer` / `/customer` to `home`.
- `showView()` rewrites `admin` to `admin-gate`, then schedules `checkAdminAccess()` when that view is selected.
- `goto()` also rewrites `admin` to `admin-gate`.
- `init()` starts the same single-page app and calls `showView(state.view)` after shared authentication and product loading.
- The Account screen includes the `adminPanelRow` entry and alert rendering has Admin-gate navigation references.
- The Admin route is therefore not an independent app or independently served page.

### Shared runtime globals used by Admin

Admin functions directly reference these shared globals/helpers:
- `sb`: the shared Supabase browser client.
- `authState`: shared authenticated user/session state.
- `state`: shared SPA state, including Admin filters and caches.
- `$` / `$$`: shared DOM query helpers.
- `showView()`: shared SPA navigation.
- `escapeHtml()`, `money()`: shared output formatting/sanitization helpers.
- Browser globals including `document`, `window`, `history`, `confirm()`, `alert()`, and `prompt()`.

The Admin code cannot be moved verbatim into a separate page without replacing or explicitly exporting these dependencies.

### Admin modules / feature groups

- Access gate: `checkAdminAccess()` (queries the signed-in user's profile role).
- Dashboard and analytics: `renderAdmin()`, `fetchAllAdminOrdersForRevenue()`, `fetchAdminProducts()`, `fetchAdminReports()`, `renderSalesTrend()`.
- Product moderation: product list/filter/detail/approve/remove and report moderation.
- Seller operations: seller list, applications, review/document viewing, closure requests.
- Order operations: order list/history, order rendering and payment-status filtering.
- Payment/refund operations: payment settings, submissions, payments and refunds.
- Finance: `loadAdminFinance()`, `openAdminSettings()`, commission holds and payout UI.
- User management: `loadAdminUsers()`, `renderAdminUsers()`; this also has a documented dependency on the `admin-users` Edge Function for privileged Auth-user operations.
- Shared event delegation: several Admin `data-admin-*` controls are handled by the monolithic document-level click handler rather than Admin-local event handlers.

## Required extraction boundaries

1. Create an explicit shared client/auth contract for the Admin app. Do not import the entire public app runtime.
2. Move Admin markup and Admin-only styles into the Admin entry point.
3. Move Admin feature modules and the Admin event-delegation handlers together; keep Buyer/Seller handlers in the public app.
4. Replace SPA-only navigation assumptions with Admin-local routing and explicit links back to the public site.
5. Preserve the existing Supabase Auth session behavior only through a reviewed shared auth integration. Do not assume localStorage/session storage sharing between separate origins.
6. Keep all privileged operations protected by Supabase RLS / guarded RPC / Edge Function authorization. Do not place a service-role key in browser code.
7. Public build verification must scan for Admin markup, Admin-only functions, Admin routes, and privileged Admin UI controls—not merely hide the menu item.

## High-risk areas requiring dedicated tests

- Auth restoration, sign-out, role changes, and stale Admin access after a session changes.
- Admin users Edge Function and any Auth-user blocking/unblocking operations.
- Payment settings, order status, refund review, seller approval/closure, product moderation, commission hold, and payout workflows.
- Seller dashboard/order flow, Buyer browse/cart/checkout, public product pages, and buyer payment methods after Admin markup and handlers are removed.
- Deep links, browser back/forward navigation, mobile viewport, and anonymous access to both Admin and public deployments.

## Safe implementation decision

Do not split the current HTML by string offsets or delete every `admin` identifier. The monolithic page contains shared client initialization, SPA routing, global event delegation, and shared helpers. Extraction must be a deliberate module migration with a compile/build/test checkpoint after each feature group.

No runtime code was modified in this dependency-mapping step.
