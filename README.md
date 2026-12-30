# PulseBridge — Client

PulseBridge is a blood donation coordination platform that connects hospitals and patients in need of blood with nearby verified donors across Bangladesh.

## Live URL

- Frontend: _Not deployed yet (add the Vercel/Netlify URL here after deployment)_
- Backend API: `http://localhost:5000` in local development

## Purpose

PulseBridge lets donors create and track blood donation requests, lets volunteers review every request and update donation status, and lets admins manage users, roles, and the full request queue. A public request feed and donor directory help coordinators find help quickly, and a Stripe-powered funding flow supports the platform.

## Key Features

- Public landing page with hero actions ("Join as a donor", "Search Donors"), live pending requests, compatibility/eligibility guidance, and a Contact Us section.
- Public `/requests` feed showing pending blood donation requests and authenticated request detail pages with a "Donate" confirmation modal.
- Email/password authentication via Better Auth, with a backend JWT exchange (`POST /api/auth/jwt`) for private API calls.
- Role-based dashboards for **donor**, **volunteer**, and **admin** with a responsive sidebar-only dashboard layout.
- Donor dashboard: recent own requests (max 3), status overview, full My Requests table with status filter, pagination, donor info, Done/Cancel actions, edit and delete-with-confirmation, and a create/edit request form with district and upazila selects.
- Admin dashboard: stat cards, status distribution chart, all-users management (avatar, name, email, role, status, block/unblock, make volunteer/admin/donor), and all blood requests with status updates, edit, and delete.
- Volunteer dashboard: same stat cards/chart, and all blood requests with status filters and status updates only.
- Public donor search (`/find-donor`) with blood group, district, and upazila selectors; no results until search is submitted.
- Funding page with donor/amount/date table, Stripe Checkout integration, and paid-funding totals.
- Profile page with read-only and editable sections, email locked, and blood group/location editing.
- Registration with avatar upload to ImgBB, dependent district/upazila selects, and no social login.
- AI blood donation chatbot widget (`POST /api/chatbot`) covering eligibility, preparation, donation process, and aftercare with a medical disclaimer.
- Toast notifications via `sonner` and responsive UI throughout.

## Tech Stack & npm Packages

- `next` 16 (App Router, Turbopack), `react` 19, `react-dom` 19, TypeScript 5
- `better-auth` and `@better-auth/mongo-adapter`, `mongodb` for authentication and session storage
- `tailwindcss` 4 and `tw-animate-css` for styling
- `lucide-react` for icons, `class-variance-authority` for component variants, `@base-ui/react` and local shadcn-style components in `src/components/ui`
- `sonner` for toast notifications

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment Variables

Create a `.env.local` (or `.env`) file:

```env
BETTER_AUTH_SECRET=your_secret
BETTER_AUTH_URL=http://localhost:3000
NEXT_PUBLIC_BETTER_AUTH_URL=http://localhost:3000
NEXT_PUBLIC_API_URL=http://localhost:5000
DATABASE_URL=mongodb://127.0.0.1:27017/pulsebridge
NEXT_PUBLIC_IMGBB_API_KEY=your_imgbb_api_key
```

## Scripts

- `npm run dev` — start the Next.js dev server
- `npm run build` — production build
- `npm run start` — start the production server
- `npm run lint` — run ESLint

## Notes

- `src/proxy.ts` protects `/dashboard/*`, `/funding/*`, and `/requests/:id` using the Better Auth session cookie presence only; role checks happen inside dashboard pages and Express APIs.
- Private API calls use `fetchWithJwt` from `src/lib/jwt.ts`, which mints and caches a backend JWT and attaches it as `Authorization: Bearer <token>`.
