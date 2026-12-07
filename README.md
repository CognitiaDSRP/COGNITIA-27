# Cognitia · Website

The official website of **Cognitia**, the inter-school techfest of Lovely Professional University, organised by DSRP. *Enter the Realm of Innovation.*

React 19, TypeScript, Vite, Tailwind CSS v4, Framer Motion, React Router, TanStack Query and React Hook Form with Zod. It talks to the Cognitia27 backend (FastAPI).

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
npm run preview  # serve the production build
npm run lint
```

In development the site calls `/api/...`, which Vite forwards to the backend at `CATALYST_URL` (default `http://localhost:8000`), so no CORS setup is needed locally.

## Configuration

Copy `.env.example` to `.env.local` and fill it in:

| Variable | Purpose |
|---|---|
| Backend API | Production uses the Railway backend configured in `src/services/catalyst.ts`; local development uses the Vite `/api` proxy. |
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

- Fest facts (dates, contacts, payment details): `src/config/fest.ts`. Items marked **TO CONFIRM** must be filled in before launch.
- Schedule, announcements, sponsors, team, FAQs: `src/data/content.ts`
- Houses and venues: `src/data/realm.ts`
- Gallery: `src/data/gallery.ts`
- Image paths: `src/config/images.ts`
- Events come from the backend.

## Deploying

`npm run build` outputs a static site in `dist/`. Any static host works; the app is a single-page app, so unknown paths must fall back to `index.html`. `vercel.json` (Vercel) and `public/_redirects` with `public/_headers` (Netlify, Cloudflare Pages) already set this up, along with long-lived caching for hashed assets and the film frames.

Before going live:

1. Set the environment variables above.
2. Add the site's origin to the backend's `CORS_ORIGINS` and to the Google OAuth client's authorised JavaScript origins.
3. Replace `cognitia.example` in `public/robots.txt` and `public/sitemap.xml` with the real domain.
4. Fill in every **TO CONFIRM** item.

## Structure

```
src/
  components/   shared UI, cart, events, home film, gallery globe
  pages/        one folder per route group
  config/       fest facts, categories, image paths
  context/      auth, cart, toasts
  data/         static content
  services/     backend client, account and payment flows, screenshot upload
public/
  film/         landing film frames (sd, hd, qhd)
  images/       brand, gallery and sponsor images
```
