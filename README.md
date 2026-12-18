# Detectify — YSSE Hackathon (Group A)

A decision aid for people in Bangladesh who want to check a **donation appeal,
a news claim, a social post, a link or an app** before acting. Every result
shows what triggered concern, what remains unknown, and one useful next step.

Built from the Software Requirements Specification v1.0 (18 Dec 2026):
one TypeScript codebase (Next.js App Router), MongoDB Atlas via the official
driver, deployable as one Vercel project.

## Initial setup — every member (≈5 minutes)

One-time setup so everyone's environment (Node version, line endings,
indent, editor) is identical. The repo enforces most of this automatically:
`.nvmrc` (Node 20), `.editorconfig`, `.gitattributes` (LF everywhere),
`.vscode/settings.json` + suggested extensions — VS Code will prompt you.

Prerequisites:

- **Node.js 20 LTS + npm** — with nvm: `nvm install` then `nvm use`
  (reads `.nvmrc`). Without nvm, install Node 20 from nodejs.org.
- **Git**, and a GitHub account with access to this repo.

Then:

```bash
git clone https://github.com/aninditactg/YSSE-Hackathon_GroupA.git
cd YSSE-Hackathon_GroupA
npm install          # installs from package-lock.json — commit lockfile changes
npm run dev          # http://localhost:3000
```

Verify your setup before writing code:

```bash
npm test             # T01–T07 must pass
npm run typecheck    # strict TypeScript, no errors
npm run build        # production build must pass
```

Optional: `cp .env.example .env.local` — only needed for MongoDB/pilot work.
Demo mode works with **no `.env` file and no database**.

Day-to-day workflow:

```bash
git checkout -b feature/<your-name>-<task>   # never commit straight to main
# ... work, then:
npm run typecheck && npm test && npm run build
git add -A && git commit -m "feat: ..."
git push -u origin feature/<your-name>-<task>   # then open a PR into main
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

## Color palette (all members: use these, don't invent new colors)

Single source of truth: CSS variables in `app/globals.css` (`:root`).
In components/CSS always use `var(--token)` — **never raw hex**.
Need a new color? Add the token in `globals.css` + a row in this table in
the same PR. Normal-text contrast must stay ≥ 4.5:1 (NFR-02), and meaning
must never rely on color alone (bands always show a text label too).

| Token | Hex | Used for |
|---|---|---|
| `--navy` | `#14304e` | Header, footer accents, score badge, table headers |
| `--teal` | `#006d6d` | Primary buttons, focus outline, result left border |
| `--teal-dark` | `#005454` | Primary button hover, check-card titles |
| `--bg` | `#f2f6f8` | Page background |
| `--card` / `--white` | `#ffffff` | Cards, inputs, text on navy/teal |
| `--ink` | `#17232e` | Body text |
| `--muted` | `#46586a` | Hints, secondary/meta text |
| `--line` | `#c9d6de` | Borders, input outlines, dividers |
| `--nav-link` | `#e7f0f5` | Nav link text on navy |
| `--hover-bg` | `#eef3f6` | Secondary button hover |
| `--tab-bg` | `#e3ecf1` | Inactive Risk Zone tab |
| `--warn-bg` / `--warn-line` | `#fdf3e3` / `#b26a00` | Demo banner, caution notices |
| `--danger-bg` / `--danger-line` | `#fdecea` / `#a42622` | Errors, form errors, code-request warning |
| `--ok-bg` / `--ok-line` | `#eaf5ec` / `#1e7b34` | Next-step box, correct quiz answer |
| `--info-bg` | `#eaf3f5` | Quiz explanations |

Band colors are **not** separate colors — bands are communicated by their
text label (“Few signals”, “Caution”, “Elevated”, “High”, “Insufficient
evidence”), never by color alone.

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

## Module M2 — Fake News Detection & Claim Verification (owner: Rabbi)

Branch: `feature/m2-news-verification` → merged to `main`.

- **Page:** `/news` — `components/news/` (form with character counter,
  Verify/Clear/Try-an-Example cycling 6 samples, loading skeleton, retry
  state, result with verdict banner, risk explanation, recommended action,
  source comparison with date/location/number differences, up to 3 related
  records, Conscious Panel lesson link). Scoped Chocolate & Sky Blue theme
  in `components/news/news.module.css`; global styles untouched.
- **Backend:** shared `POST /api/checks` dispatcher (`kind: "news"`, owned
  by Istiak Ashan) now routes to `lib/server/news.service.ts`
  (`verifyNews`, injectable repository for tests). Rules in
  `lib/rules/news.ts`: Unicode/Bengali-digit normalization, exact matching,
  Jaccard ≥ 0.50 related suggestions only, compatible date/place/subject +
  active/unexpired gating, N1 70 / N2 35 / N3 0, conflicting/unverified →
  score `null`. Response adds `verificationStatus` + `relatedClaims`
  alongside the shared contract fields.
- **Data:** `lib/data/newsReferences.ts` — 33 fictional records (EN/Bangla/
  Banglish; education, university, scholarship, employment, public service,
  technology, financial, emergency, social rumors; supported/contradicted/
  mixed, one expired, one conflicting pair). Seed into MongoDB `references`
  with `npm run seed` (upsert by `referenceId`, safe to re-run). Without
  `MONGODB_URI` the page runs on these fixtures; with it, `searchNews`
  queries Atlas and excludes expired records. DB failure → 503, never a
  verdict.
- **Samples to try:** metro contradiction, scholarship supported, 9-July
  unverified, bus-fare conflicting, বাংলা metro supported, Banglish
  admission (৩০ digits).
- **Tests:** `tests/news/` (normalization/similarity + all 15 spec
  scenarios). Run `npm test`.
- **Integration notes / limitations:** no Tailwind (project uses
  `app/globals.css` tokens; adding Tailwind is a global-UI decision for
  Efaz). Nayem's URL helper is not yet in the repo, so http(s) `sourceUrl`
  validation lives in the Zod schema + `news.service`. Atlas execution of
  the seed needs real credentials — code paths are implemented and the
  fixture path is what tests/smoke tests exercise. Scoring stays in the
  shared engine (`lib/rules/scoring.ts`); M2 only emits N1/N2/N3 signals.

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
