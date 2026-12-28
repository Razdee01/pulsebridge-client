// Canonical private Funding route shared by the Navbar, dashboard sidebar,
// and Stripe success/cancel return URLs.
//
// Route protection lives in `src/proxy.ts` (cookie/session-based, no
// localStorage auth, no role gating):
//   matcher: ["/dashboard/:path*", "/funding/:path*", "/requests/:id"]
// `/requests` (public feed) and `/find-donor` stay public.
// `src/proxy.ts` only checks for the Better Auth session cookie. Private API
// calls use `src/lib/jwt.ts` (`fetchWithJwt`) to mint/cache a backend JWT via
// `POST /api/auth/jwt` (credentials: "include") and send it as a Bearer token;
// RBAC stays in dashboard layouts and Express APIs.
export const FUNDING_ROUTE = "/dashboard/funding";
export const FUNDING_CURRENCY = "usd";
