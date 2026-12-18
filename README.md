# Detectify — YSSE Hackathon (Group A)

A decision aid for people in Bangladesh who want to check a **donation appeal,
a news claim, a social post, a link or an app** before acting. Every result
shows what triggered concern, what remains unknown, and one useful next step.

Built from the Software Requirements Specification v1.0 (18 Dec 2026):
one TypeScript codebase (Next.js App Router), MongoDB Atlas via the official
driver, deployable as one Vercel project.

## Run it (demo mode — no database needed)

```bash
npm install
npm run dev        # http://localhost:3000
```

Without `MONGODB_URI`, checks run against a small built-in **fictional**
fixture dataset (size + date are shown on the home page, per SRS §01.3).
Try each form's **“Use sample data”** button — e.g. the donation sample
scores **D1 + D2 = 50 (Elevated)**, the listed link host scores **70 (High)**.

```bash
npm test           # acceptance scenarios T01–T07 (SRS §14)
npm run typecheck  # strict TypeScript
npm run build      # production build
```

## With MongoDB Atlas (pilot)

Set the variables from `.env.example` (copy to `.env.local`, never commit
secrets), then seed the same fictional records:

```bash
npm run seed
```

`lib/server/repositories.ts` switches automatically: no `MONGODB_URI` →
fixtures; configured → MongoDB `references`/`campaigns` collections. A
database failure returns **503 “Verification unavailable”**, never a clean
verdict (NFR-07). On Vercel, set Preview and Production variables separately.

| Variable | Purpose |
|---|---|
| `MONGODB_URI` / `MONGODB_DB` | Server-only Atlas connection (required at Mongo startup) |
| `MATCH_HMAC_KEY` | HMAC key for payment-number digests (DATA-01) |
| `RATE_LIMIT_KEY` | HMAC key for rate-limit buckets |
| `DEMO_MODE` | `true` = fictional demo data, reporting disabled |
| `AUTH_SECRET` | P1 session secret (not used in P0) |

## Project map (SRS §09)

```
app/(public)/          Pages: / /donation /news /social /risk-zone /learn (+ P1 placeholders)
app/api/checks/        POST /api/checks — discriminated by kind (guest)
app/api/lessons/       GET  /api/lessons?kind=&signal=
app/api/history|reports, app/api/admin/cases/[id]/   P1 stubs → 501 P1_NOT_IMPLEMENTED
components/            Forms, ResultCard, SessionDashboard (guest counts), SiteHeader
lib/contracts/         Zod schemas + shared result/error types (strict, no unknown keys)
lib/rules/             Pure rule functions per module: donation, news, social, link, app, scoring, text
lib/server/            Mongo client, HMAC digests, rate limit, repositories, check service
lib/data/              Fictional fixtures, lessons + Conscious Panel quiz, sample inputs
scripts/seed.ts        Repeatable Mongo seed (indexes + upserts)
tests/checks.test.ts   T01–T07 acceptance tests
```

Routes from SRS §02: `/` (five checks, sample result, data scope, guest
dashboard), `/donation`, `/news`, `/social`, `/risk-zone` (Link/App tabs),
`/learn` (Conscious Panel), and P1 pages `/history`, `/reports`, `/admin`.

## Scoring (rule set v1, SRS §08)

| Check | Signals (points) |
|---|---|
| Donation | D1 shared number 30 · D2 story reused 20 · D3 payment pressure 10 |
| News | N1 contradicted 70 · N2 mixed 35 · N3 supported 0 (one only; conflicting/unverified → no score) |
| Social | S1 handle differs 25 · S2 code request 40 · S3 urgency 10 · S4 advance fee 20 |
| Link | L1 listed host 70 · L2 lookalike brand 25 · L3 shortener 10 · L4 numeric IP 15 |
| App | A1 publisher/package mismatch 35 · A2 unsolicited install 25 · A3 remote control 25 · A4 reviewed warning 70 |

Bands: 0–19 Few signals · 20–49 Caution · 50–69 Elevated · 70–100 High ·
no score = Insufficient evidence. Scores are capped at 100, never added
across modules, and unavailable data never earns points.

## Member handover — who works on what

Work on a **feature branch** (`feature/<name>-<task>`) and open a PR into
`main`; keep `main` deployable (CI must pass: typecheck, tests, build).

- **Frontend / UX member** — `app/(public)/**`, `components/**`.
  Next: responsive polish at 360px/1280px, keyboard-focus audit (T08),
  bilingual (EN/BN) dictionaries for the P1 pilot (NFR-08).
- **Backend / rules member** — `lib/rules/**`, `lib/server/checkService.ts`,
  `app/api/**`. Next: tune phrase lists (EN/Bangla/Banglish) with the
  safety-warning exclusions intact, add the evaluation set of 10 unseen
  examples per module (SRS §14), keep rules pure (no DB writes).
- **Data / QA member** — `lib/data/fixtures.ts`, `scripts/seed.ts`, `tests/**`.
  Next: run T09 (disconnect Atlas → 503, exceed quota → 429, check logs hold
  no raw inputs), verify seeded counts match the home-page scope table.

**P1 pilot (do not build before the DEP-03 gate):** sign-in with an
established session library + HttpOnly cookies, private saved history
(redacted snapshots, 30-day TTL), report submission + moderation queue +
appeals, and moving the demo rate limiter to the Mongo `limits` collection.
The stub endpoints and placeholder pages mark exactly where this lands;
collection schemas are in SRS §11.

## Safety rules baked in (do not regress)

- Submitted links are **never fetched** — parsing only; user links render as inert text.
- Payment numbers are compared as **HMAC-SHA-256 digests**; raw numbers never reach logs, history or responses.
- A request limit of 16 KiB, strict schemas, no-store cache headers, 20 checks/min rate limit.
- No claims of definitive truth/safety; inconclusive results show no numeric badge.
- Excluded forever (SRS §01.1): payments, automatic takedowns, person blacklists, live scraping, running APKs.
