# HeatWise v1 → v2

Written for interviews: what was wrong with v1, and what v2 does about it.

| v1 problem (found in audit, Dec 2026) | v2 |
| --- | --- |
| One React file of 12,086 lines held every screen | Feature folders; largest file ~560 lines (the wizard); engine has no UI or I/O |
| 76 Prisma models, most unused (telemetry, governance, partner ops…) | 9 tables, every one used by a screen |
| 112 ESLint errors, 33 TypeScript errors | 0 and 0, enforced in CI |
| Landing page rendered client-only; crawlers saw only "HEATWISE" | Server-rendered pages with real content and metadata |
| SQLite in dev, Postgres in prod, patched by a build script | Postgres everywhere (PGlite locally), migrations checked for drift in CI |
| Recommendations from an ML subprocess with three fallbacks nobody could explain | One deterministic engine; every plant shows the reasons it was picked or left out |
| Cooling numbers with no stated method | Documented model, every constant on `/method`, always shown as a range |
| Plan counts could exceed what fits | Layout packs real footprints; counts are what fits, then trimmed to budget |
| No end-to-end tests of the journey | Playwright covers homeowner and installer, incl. access control |
| Phone OTP auth tied to Twilio | Better Auth email/password (+ Google), DB sessions, rate limits, origin checks |

## Talking points

- **Why rules, not ML?** There is no labelled outcome data yet. A transparent scorer is honest, testable and explainable; outcomes collected from real gardens can train a model later.
- **Why PGlite?** Same SQL as production, no Docker, and each e2e run gets a fresh database.
- **Hardest bug:** packing wide shade plants into a narrow strip. Fixed by stretching their footprint along the strip at equal area, with a test per compass side.
- **What I would add next:** email verification and password reset, installer verification, outcome tracking (actual surface temperatures) to calibrate the model.
