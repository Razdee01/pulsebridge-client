# PulseBridge — Client

**Project name:** PulseBridge

## Purpose

PulseBridge is a blood donation coordination platform that connects hospital and patient blood requests with verified donors by blood group, district, and upazila. Donors can post, edit, and track requests and commit to donate; volunteers review requests and update statuses; admins manage users, roles, account status, and the full request queue.

## Live URL

- **Frontend deployment:** _Pending_ — no deployed URL is configured in this repository yet. Placeholder: `https://<your-deployment>.vercel.app`
- **Backend API:** `NEXT_PUBLIC_API_URL` (local default `http://localhost:5000`, served by the sibling `../pulsebridge-server` project)
- **Local development:** `http://localhost:3000`

## Credentials

No demo accounts or passwords are seeded or documented in this repository. Do not put real or production passwords in this file.

| Role | Demo credentials in repo | How to get an account |
| --- | --- | --- |
| Donor | None seeded | Register at `/register`; new profiles default to `donor` |
| Volunteer | None seeded | An existing admin promotes a donor via `/dashboard/all-users` → **Make Volunteer** |
| Admin | None seeded | An existing admin promotes a user via **Make Admin**; the first admin must be assigned `role: "admin"` in MongoDB (`userprofiles`) |

Role promotion is admin-protected and is **not** available on public sign-up. Admins cannot demote or block their own account (the API rejects this with `409`).

## Key features

- **Blood donation requests:** create, edit, and delete-with-confirmation requests with blood group, recipient/hospital details, date/time, and district/upazila selects; public pending-only feed at `/requests`; authenticated detail page `/requests/[id]` showing full request info and a **Donate** confirmation modal that moves a request to `inprogress` and shows donor info; owners can mark in-progress requests **Done** or **Cancel**; status transitions and owner/admin permissions are enforced by the backend API.
- **Donor search:** `/find-donor` filters active donors by blood group, district, and dependent upazila (select dropdowns), with results shown only after submitting the search (`GET /api/donors`).
- **Better Auth + JWT sync:** email/password authentication via Better Auth (`src/lib/auth.ts`, MongoDB adapter, DB `pulsebridge`) with the route handler at `/api/auth/[...all]`; private API calls use `fetchWithJwt` (`src/lib/jwt.ts`), which mints and caches a backend JWT from `POST /api/auth/jwt` with credentials included, attaches `Authorization: Bearer <token>`, retries once on `401`, and is cleared on logout. `src/proxy.ts` only checks for the Better Auth session cookie on `/dashboard/*`, `/requests/[id]`, and `/funding/*`; role checks live in dashboard pages and backend APIs.
- **Donor / Volunteer / Admin dashboards:** role-aware dashboard layout with responsive sidebar (mobile Sheet menu). Donor home shows the latest 3 own requests (hidden when empty); volunteer/admin home shows totals (donors, funding, requests) and a status-overview bar chart. My Requests has status filters, pagination, donor info, Done/Cancel, Edit, and Delete confirm. Admin user management provides search, role/status filters, avatars, explicit Make Volunteer / Make Admin / Make Donor buttons, and Block/Unblock; admin and volunteer request queues provide status updates (admins also get Edit and Delete).
- **Blocked-user enforcement:** blocked accounts receive `403` from protected create/edit/donate request endpoints; the UI surfaces the returned error in an alert and toast. Blocked users can still sign in and browse.
- **ImgBB avatar upload (register + profile):** client-side image validation (JPG/PNG/WebP/GIF, max 5 MB) and upload to ImgBB via `NEXT_PUBLIC_IMGBB_API_KEY` (`src/lib/imgbb.ts`); profile edits sync name/avatar with Better Auth (`authClient.updateUser`) and the backend profile (`PATCH /api/users/me`). Email is locked on the profile page.
- **Navbar / shell avatar & navigation:** shared public Navbar with auth-aware links and a signed-in avatar dropdown (Dashboard, Logout); dashboard sidebar shows the user avatar, role badge, and Sign Out; auth pages hide the floating chatbot.
- **Stripe funding & verification:** `/dashboard/funding` lists paid donations (name, amount, date, pagination) with a paid total, and starts a Stripe test Checkout Session through the backend (`POST /api/funding/checkout`); returning to `/dashboard/funding?session_id=...` verifies payment via `POST /api/funding/confirm`, while `?canceled=1` shows a canceled notice. No Stripe SDK is installed in this client package — Checkout is server-driven.
- **AI chatbot with fallback:** floating `BloodDonationChatbot` (`src/components/chat/BloodDonationChatbot.tsx`, available on public pages and dashboard, hidden on login/register) calls `POST /api/chatbot`; guests and signed-in users are supported via `fetchWithJwt(..., { silentAuth: true })`, showing suggested links and a medical disclaimer (backend provides rate limiting and a deterministic fallback when no LLM provider key is configured).
- **Toast notifications:** `sonner` `<Toaster />` mounted globally in `src/app/layout.tsx`, with success/error toasts across auth, requests, funding, profile, and admin actions.
- **Loading / empty / error / not-found states:** per-page loading skeletons and spinners, empty-state messages (for example no requests, no donors yet, no funding), inline `role="alert"` errors, and the Next.js default 404 page rendered inside the shared layout (there is no custom `not-found.tsx`).
- **Legal / info sections:** home page includes Blood Compatibility, Eligibility, How It Works, and Contact Us sections (with a demo contact form that confirms via toast), plus footer emergency/medical disclaimers, useful links, quick blood-group links, and contact details. There are no separate Privacy or Terms routes.
- **Responsive UI:** Tailwind CSS styling with shared Navbar/Footer on public pages and a dedicated sidebar shell for dashboard routes.

## Main routes

| Route | Description |
| --- | --- |
| `/` | Home: hero, urgent pending requests, blood compatibility, eligibility, how it works, contact section |
| `/requests` | Public pending blood donation requests feed (recipient, location, date/time, blood group) |
| `/requests/[id]` | Request detail (login required) with Donate confirmation modal |
| `/find-donor` | Public donor search by blood group, district, and upazila |
| `/login` | Better Auth email/password sign-in |
| `/register` | Better Auth sign-up with avatar upload, blood group, phone, district/upazila |
| `/dashboard` | Role-aware overview (donor recent requests; volunteer/admin stats and status chart) |
| `/dashboard/my-donation-requests` | Donor's requests table with filters, pagination, edit/delete/status actions |
| `/dashboard/create-donation-request` | Create a donation request form |
| `/dashboard/edit-request/[id]` | Edit an existing request (owner or admin) |
| `/dashboard/all-blood-donation-request` | All-requests queue (volunteer: status updates only; admin: edit/delete too) |
| `/dashboard/admin/requests` | Admin request management queue |
| `/dashboard/admin/users` | Admin user management (search, filters, role/status) |
| `/dashboard/all-users` | Alias route rendering the same admin user management page |
| `/dashboard/funding` | Funding list, paid total, and Stripe Checkout modal/return handling |
| `/dashboard/profile` | Profile view/edit with locked email, selects, avatar upload/URL |
| `/dashboard/requests/new` | Legacy redirect to `/dashboard/create-donation-request` |
| `/dashboard/volunteer/requests` | Legacy redirect to `/dashboard/all-blood-donation-request` |
| `/api/auth/[...all]` | Better Auth Next.js route handler (`GET` and `POST`) |

`src/proxy.ts` matches `/dashboard/:path*`, `/funding/:path*`, and `/requests/:id`, redirecting unauthenticated visitors to `/login?callbackUrl=...` based on Better Auth session cookie presence only.

## Tech stack

- **Framework:** Next.js `16.5.3` (App Router) with React `19.3.1` and React DOM `19.3.1`
- **Language:** TypeScript `^5`
- **Styling / UI:** Tailwind CSS `4.3.3` with `@tailwindcss/turbopack` `4.3.3`, `tw-animate-css`, Base UI (`@base-ui/react`), shadcn-style components in `src/components/ui`, `lucide-react` icons, `class-variance-authority`; Geist / Geist Mono fonts via `next/font/google`
- **Auth & data:** Better Auth `1.7.31` (email/password only) with `@better-auth/mongo-adapter` `1.7.31` and `mongodb` `7.10.1`; MongoDB database name is hardcoded as `pulsebridge` in `src/lib/auth.ts`
- **Toast:** Sonner `2.0.8`
- **Payments:** Stripe test-mode Checkout is created/verified by the backend Express API (`stripe` lives in the server package, not in this client)
- **Chatbot:** backend `POST /api/chatbot` (no LLM SDK in this client package)

## npm packages used

### Dependencies (`package.json`)

| Package | Version |
| --- | --- |
| `@base-ui/react` | `^1.10.0` |
| `@better-auth/mongo-adapter` | `^1.7.31` |
| `better-auth` | `^1.7.31` |
| `class-variance-authority` | `^0.7.1` |
| `cn` | `^0.5.2` |
| `lucide-react` | `^1.96.0` |
| `mongodb` | `^7.10.1` |
| `next` | `16.5.3` |
| `react` | `19.3.1` |
| `react-dom` | `19.3.1` |
| `shadcn` | `^4.24.1` |
| `sonner` | `^2.0.8` |
| `tw-animate-css` | `^1.5.0` |

### Dev dependencies (`package.json`)

| Package | Version |
| --- | --- |
| `@tailwindcss/turbopack` | `4.3.3` |
| `@types/node` | `^20` |
| `@types/react` | `^19` |
| `@types/react-dom` | `^19` |
| `babel-plugin-react-compiler` | `1.0.0` |
| `eslint` | `^10` |
| `eslint-config-next` | `16.5.3` |
| `tailwindcss` | `4.3.3` |
| `typescript` | `^5` |

## Getting started

1. **Start the backend first** in the sibling server project (`../pulsebridge-server`, Express API on port `5000`):

   ```bash
   cd ../pulsebridge-server
   npm install
   # Configure .env (PORT=5000, MONGO_URI, JWT_SECRET, CLIENT_URL=http://localhost:3000,
   # STRIPE_SECRET_KEY test key; optional chatbot provider keys)
   npm run dev
   ```

2. **Install and configure the client:**

   ```bash
   npm install
   ```

   Create `.env.local` (or `.env`; files matching `.env*` are gitignored):

   ```env
   BETTER_AUTH_SECRET=replace-with-a-long-random-secret
   BETTER_AUTH_URL=http://localhost:3000
   NEXT_PUBLIC_BETTER_AUTH_URL=http://localhost:3000
   # MongoDB connection string used by src/lib/auth.ts (database name "pulsebridge" is selected in code)
   DATABASE_URL=mongodb://127.0.0.1:27017/pulsebridge
   NEXT_PUBLIC_API_URL=http://localhost:5000
   NEXT_PUBLIC_IMGBB_API_KEY=your_imgbb_api_key
   ```

   Notes:
   - The auth helper reads the MongoDB URI from `DATABASE_URL` (not `MONGODB_URI`) and uses the `pulsebridge` database.
   - `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` may exist in a local env file, but social login is not enabled; authentication is email/password only.
   - `NEXT_PUBLIC_IMGBB_API_KEY` is used by `src/lib/imgbb.ts` for avatar uploads on register/profile; if missing or rejected by ImgBB, the upload fails with a visible error and avatar URL editing still works.

3. **Run the development server:**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

## Scripts

Exact scripts from `package.json`:

| Command | Script |
| --- | --- |
| `npm run dev` | `next dev` |
| `npm run build` | `next build` |
| `npm run start` | `next start` |
| `npm run lint` | `eslint` |

## Repository

```text
origin  https://github.com/Razdee01/pulsebridge-client.git (fetch)
origin  https://github.com/Razdee01/pulsebridge-client.git (push)
```

- GitHub: https://github.com/Razdee01/pulsebridge-client.git
- Backend server: sibling project `../pulsebridge-server`
