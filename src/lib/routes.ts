// Canonical private Funding route shared by the Navbar, dashboard sidebar,
// and Stripe success/cancel return URLs.
//
// Route protection lives in `src/proxy.ts` (cookie/session-based, no
// localStorage auth, no role gating):
//   matcher: ["/dashboard/:path*", "/funding/:path*", "/requests/:id"]
// `/requests` (public feed) and `/find-donor` stay public.
// The backend funding/request APIs read the Better Auth session cookie via
// `credentials: "include"`; RBAC stays in dashboard layouts and Express APIs.
export const FUNDING_ROUTE = "/dashboard/funding";
export const FUNDING_CURRENCY = "usd";
