# HeatWise

Plan a container garden that cools your rooftop, terrace or balcony.

You pick a place, size the space (typed, or measured from a photo), say how much sun and water it gets and what you want from it. HeatWise pulls a year of real local weather, picks plants that will survive it, lays them out, prices the plan to your budget and estimates how much cooler the floor and the room below will get, with the working shown. You can share the plan, see an AI before-and-after of your own photo, and ask local installers for quotes.

## The user journey

```
Landing ──► Sign up (homeowner | installer)
               │
   homeowner   ▼
           Dashboard ──► New project wizard
                          1 Place      (Open-Meteo geocoding)
                          2 Space      (typed, or photo + A4 reference)
                          3 Sun/water  (hours, afternoon-sun side, tap)
                          4 Goals      (food, flowers, low upkeep, pet-safe, budget)
                               │
                               ▼
                         Plan page ── edit inputs ─► plan rebuilt
                          • cooling estimate (ranges)  • layout drawing
                          • plants + reasons           • costs, water, load
                          • climate chart              • left-out plants + reasons
                          • share link (/r/…)          • print / PDF
                          • photo + AI before/after    • ask for quotes
                               │
   installer                   ▼
           Requests inbox ──► send quote ──► homeowner accepts
           (phone revealed only after quoting)
```

## Stack

| Layer | Choice | Why |
| --- | --- | --- |
| App | Next.js 16 App Router, React 19, TypeScript `strict` + `noUncheckedIndexedAccess` | Server components render plans on the server, so pages are fast and crawlable. |
| Styling | Tailwind CSS 4, self-hosted fonts | No layout shift, no Google Fonts call at runtime. |
| Data | Postgres via Drizzle ORM; PGlite (embedded Postgres) for local dev and tests | One SQL dialect everywhere. No Docker needed to run locally. |
| Auth | Better Auth (email + password, optional Google), DB sessions | Roles, rate limiting, CSRF/origin checks built in. |
| Climate | Open-Meteo archive + geocoding | Free, no key, ERA5 reanalysis. Cached 30 days per ~11 km cell. |
| AI image | OpenAI image edit, behind a per-user daily limit | Optional: the app works fully without a key. |
| Tests | Vitest (engine, geometry, climate), Playwright (full journey, two roles) | CI runs lint, types, unit, migration drift, build, then e2e. |

## Project layout

```
src/
  app/                    routes (pages + /api route handlers)
    (auth)/               sign-in, sign-up
    (app)/                dashboard, projects/new, projects/[id], projects/[id]/edit, installer
    r/[shareId]/          public read-only plan
    method/               "How we estimate": every constant, explained
    api/                  JSON API, all inputs validated with zod
  lib/
    engine/               pure, deterministic plan engine (no I/O)
      catalog.ts          34 plants with traits and typical prices
      score.ts            hard filters + explainable 0–100 score
      layout.ts           zones + grid packing; counts = what physically fits
      cooling.ts          documented cooling/energy model
      plan.ts             orchestration + budget trimming + warnings
    climate/              Open-Meteo client, cache, pure summariser
    measure/              photo measurement geometry (shoelace, self-intersection)
    services/             DB-backed use cases (projects, quotes, images, AI)
    db/                   Drizzle schema + client (Postgres or PGlite)
  components/             UI; plan drawing is pure SVG (prints, renders server-side)
drizzle/                  generated SQL migrations
tests/                    unit tests
e2e/                      Playwright journey + Open-Meteo mock server
```

## Run it locally

Needs Node 20.18+.

```bash
npm install
cp .env.example .env          # set BETTER_AUTH_SECRET (openssl rand -base64 32)
npm run dev                   # http://localhost:3000, embedded Postgres in ./.data
npm run db:seed               # optional: demo accounts + a sample project (server must be running)
```

Leave `DATABASE_URL` empty to use the embedded database. It migrates itself on first request.

Demo accounts after seeding:

- Homeowner: `demo@heatwise.app` / `heatwise-demo-2026`
- Installer: `installer@heatwise.app` / `heatwise-demo-2026`

## Tests

```bash
npm run check        # lint + typecheck + unit tests
npm run test:e2e     # full journey in Chrome against a mocked Open-Meteo
```

The e2e suite signs up a homeowner, checks validation, builds a plan, edits the budget, shares it, opens the share link logged out, asks for quotes, signs up an installer, checks the phone is hidden until they quote, quotes, accepts, and checks another user gets a 404 on the project.

## Deploy (Vercel + Neon)

1. Push this folder to a new GitHub repo and import it in Vercel.
2. Add a Postgres database (Vercel Storage → Neon). It sets `DATABASE_URL`.
3. Set env vars: `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` (your production URL), and optionally `OPENAI_API_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`.
4. Deploy. `vercel-build` applies migrations, then builds.

Production refuses to start on the embedded database unless `ALLOW_EMBEDDED_DB=1`.

## Security and privacy

- Every project query is scoped by owner; a project that is not yours returns 404, not 403, so ids cannot be probed.
- Ids are 16-character random strings (≈79 bits), share ids 12; no sequential ids.
- Installers see the plan, size and city. The homeowner's phone is shown only to installers who have quoted; email is never shown.
- Role is set once at sign-up; the auth update hook strips any attempt to change it.
- Uploads: 4 MB cap, type checked by magic bytes, re-encoded client-side (which also strips EXIF GPS).
- Images are served only to the owner, or publicly when the project is shared.
- AI images are rate limited per user per day.
- Security headers (HSTS, frame denial, nosniff, referrer and permissions policy) on every route.
- `next` redirects after sign-in accept only same-site paths.

## Known limits

- Cooling numbers are planning estimates from a simple physical model, shown as ranges. They are not measured results.
- Photo measuring assumes a roughly top-down photo; expect ±15 %.
- Plant prices are typical city nursery prices and will vary.
- No email verification or password reset yet (Better Auth supports both; needs an email provider).
