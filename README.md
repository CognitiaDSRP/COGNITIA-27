# Cognitia · Website

The official website of **Cognitia**, the inter-school techfest of Lovely Professional University, organised by DSRP. *Enter the Realm of Innovation.*

React 19, TypeScript, Vite, Tailwind CSS v4, Framer Motion, React Router, TanStack Query and React Hook Form with Zod. It talks to the Cognitia27 backend (FastAPI).

## Run it

```bash
cd frontend
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
npm run preview  # serve the production build
npm run lint
```

In development the site calls `/api/...`, which Vite forwards to the backend at `CATALYST_URL` (default `http://localhost:8000`), so no CORS setup is needed locally.

## Configuration

Copy `frontend/.env.example` to `frontend/.env.local` and fill it in:

| Variable | Purpose |
|---|---|
| `VITE_API_URL` | Optional production backend URL. Leave empty to use Railway; local development uses the Vite `/api` proxy. |
| `VITE_GOOGLE_CLIENT_ID` | Optional override; normally read from the backend's `/auth/config`. |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_PROOF_BUCKET` | Public storage bucket for payment screenshots (required in production). |
| `VITE_MAINTENANCE` | `true` shows the maintenance page on every route. |

## Pages

| Route | Page |
|---|---|
| `/` | Scroll film landing |
| `/events`, `/events/:id` | Events with filters; event details and registration |
| `/cart` | Register for several events at once, one payment for the paid ones |
| `/schedule`, `/stay` | Three-day schedule; stays and meal passes |
| `/gallery`, `/sponsors`, `/about` | Gallery, sponsors, about the fest |
| `/profile` | Registrations, teams and payments |
| `/admin` | Payment verification and participants (admins only) |
| `/login`, `/signup`, `/join` | Google sign-in and profile completion |
| `/announcements`, `/contact`, `/results` | Support pages |

## Content

- Fest facts (dates, contacts, payment details): `frontend/src/config/fest.ts`. Items marked **TO CONFIRM** must be filled in before launch.
- Schedule, announcements, sponsors, team, FAQs: `frontend/src/data/content.ts`
- Houses and venues: `frontend/src/data/realm.ts`
- Gallery: `frontend/src/data/gallery.ts`
- Image paths: `frontend/src/config/images.ts`
- Events: `frontend/src/data/events.json` (names, descriptions, posters, brochures, dates and times, team sizes, fees, status). The events, schedule and cart pages read it directly and never call the backend; `event_id` is the matching row in the backend, created by `backend/scripts/seed_events.py` from a copy of the same file. Posters are in `frontend/public/images/events`, brochures in `frontend/public/rulebooks`.

## Backend calls

Browsing (events, schedule, sponsors, gallery) makes no backend calls. A signed-in visitor is remembered with their session, so opening the site doesn't call the backend either. The dashboard loads everything (profile, registrations with teams, payments, stays) with one `GET /me/overview`, cached and refetched only after a change. Registering, paying and team changes are the only other calls.

## Deploying

Set the hosting project's root/base directory to `frontend`. `npm run build` there outputs a static site in `frontend/dist/`. Client-side routes fall back to `index.html` through the config files in `frontend/`. Cloudflare Pages uses its default single-page app routing. `frontend/public/_headers` provides cache rules for Netlify and Cloudflare, and `frontend/vercel.json` provides the Vercel cache rules.

Before going live:

1. Set the environment variables above.
2. Add the site's origin to the backend's `CORS_ORIGINS` and to the Google OAuth client's authorised JavaScript origins.
3. Replace `cognitia.example` in `frontend/public/robots.txt` and `frontend/public/sitemap.xml` with the real domain.
4. Fill in every **TO CONFIRM** item.

## Structure

```
frontend/src/
  components/   shared UI, cart, events, home film, gallery globe
  pages/        one folder per route group
  config/       fest facts, categories, image paths
  context/      auth, cart, toasts
  data/         static content
  services/     backend client, account and payment flows, screenshot upload
frontend/public/
  film/         landing film frames (sd, hd, qhd)
  images/       brand, gallery and sponsor images
```

## Backend

The FastAPI backend, database migrations, deployment scripts, and setup notes are in the backend directory, compose.yaml, and context_backend.md. See [docker.md](docker.md) for Docker commands, backend/MIGRATIONS.md for migration notes, and backend/ADMIN_OPERATIONS.md for admin operations.
