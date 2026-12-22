<div align="center">

# Detectify

### Fraud & Anomaly Detection — a decision aid for Bangladesh

**Check a donation appeal, a news claim, a social post, a link or an app before you act.**
*Show what triggered concern, what remains unknown, and one useful next step.*

![Next.js](https://img.shields.io/badge/Next.js-15-35251F?style=for-the-badge&logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?style=for-the-badge&logo=typescript)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=for-the-badge&logo=mongodb)
![Vercel](https://img.shields.io/badge/Vercel-1_Project-000000?style=for-the-badge&logo=vercel)

`Software Requirements v1.0 · 18 Dec 2026 · Hackathon Edition`

</div>

---

## Contents

- [Why Detectify](#why-detectify)
- [Features at a glance](#features-at-a-glance)
- [Team](#team--ownership)
- [Color palettes](#color-palettes)
- [Tech stack](#tech-stack)
- [Quick start](#quick-start--every-member-5-minutes)
- [Project structure](#project-structure)
- [How scoring works](#how-scoring-works)
- [Module M2 — News Verification](#module-m2--fake-news-detection--claim-verification-rabbi)
- [API contract](#api-contract)
- [With MongoDB Atlas](#with-mongodb-atlas-pilot)
- [Roadmap](#roadmap-srs-priorities)
- [Requirements in detail (SRS)](#requirements-in-detail-from-srs-v10)
- [Three-minute demo script](#three-minute-demo-script)
- [Safety rules](#safety--privacy-rules-never-regress)
- [Contributing](#contributing)

---

## Why Detectify

> A donor receives an urgent appeal through a social post. Before sending
> money or forwarding it, Detectify helps them inspect the evidence.

Every result explains its scope, shows evidence in plain language, and
suggests **one independent verification step**. The user makes the final
decision — Detectify never claims definitive truth or safety.

| Principle | In practice |
|---|---|
| No account needed | Guests complete every P0 check without signing in |
| Evidence, not verdicts | Each signal shows its reason, points, coverage and skipped checks |
| Unknown stays unknown | Inconclusive results show **no numeric score** — absence is never proof |
| Never fabricate | No invented citations, sources or "fake" labels for unknown claims |
| Fictional demo data | Sized and dated openly on the home page for judges |

---

## Features at a glance

| Check | Route | What it does | Status |
|---|---|---|---|
| Donation | `/donation` | Story reuse (D2), shared payment number (D1), payment pressure (D3) vs reviewed campaigns | P0 integrated |
| **News — M2** | `/news` | Claim vs reviewed references; Supported / Contradicted / Mixed / Unverified / Conflicting; source comparison + related news | **Complete** |
| Social trust | `/social` | Handle vs reviewed directory, code-request / urgency / advance-fee detection incl. Bangla & Banglish | P0 integrated |
| **Risk Zone — M4** | `/risk-zone` | Link host inspection (never fetched) + app publisher/package comparison (never installed) | **Complete** |
| Conscious Panel | `/learn` | One lesson per check + 5 practice scenarios with first-attempt scoring | P0 integrated |
| Guest dashboard | `/` | Session-only check counts (in memory), inconclusive shown separately | P0 integrated |
| History · Reports · Admin | `/history` `/reports` `/admin` | Saved results, moderation, appeals | P1 pilot (scaffolded) |

---

## Team & ownership

One module, one owner. Respect the boundaries — reuse shared pieces,
don't overwrite another member's area.

| Member | Owns |
|---|---|
| **Md Rabbi Miah (Shahed)** | Project lead — setup, integration & main-branch releases · **M2 — Fake News Detection & Claim Verification** (`/news`) |
| **Al Amin** | MongoDB connection & shared database infrastructure, seed structure |
| **Istiak Ashan** | Shared API dispatcher (`POST /api/checks`) & risk scoring engine |
| **Nayem** | Shared URL validation & Risk Zone |
| **Efaz** | Global UI components, dashboard & Three.js |
| **Anindita** | Conscious Panel, lessons & deployment |

---

## Contributions

What each member shipped into `main` (from the git history). Module owners
reviewed their own areas; integration and release management was done by
Md Rabbi Miah.

### Md Rabbi Miah (Shahed) — project lead & M2 owner

- **Project foundation:** Next.js App Router + strict TypeScript scaffold,
  shared Zod contracts, `POST /api/checks` and `/api/lessons` routes, the
  MongoDB repository layer with fixture demo mode, the idempotent seed
  script, Vitest setup and the SRS acceptance tests (T01–T07).
- **M2 — Fake News Detection & Claim Verification (`/news`):** the news
  verification rules (Unicode/Bengali-digit normalization, exact matching,
  Jaccard ≥ 0.50 suggestions, date/place/subject gating, expired-record
  exclusion, N1 70 / N2 35 / N3 0 with `null` for unverified and conflicting
  sources), a 33-record English/Bangla/Banglish fictional dataset, MongoDB
  queries, the `news.service` handler, the full `/news` UI (banner, form,
  result, source comparison, related news, live coverage), the
  multi-dimension "Trust signals" breakdown, and all 15 module test
  scenarios plus live-search/API tests.
- **Shared UI/UX:** navbar redesign (centered links, Scan Now, Bangla/English
  and light/night toggles), brand logo mark, footer and hero redesigns,
  animated score gauge used by every result view, flat 2D ambient background,
  the Conscious Panel redesign and the voice + camera/PDF OCR input tools.
- **Database & deployment:** set up the MongoDB Atlas database and the
  environment configuration (`.env.local`, HMAC/rate-limit keys), and helped
  with the Vercel deployment setup (project configuration and environment
  variables for Preview/Production).
- **Integration & releases:** merging member branches (M3 conflict
  resolution), keeping `main` deployable, seeding the demo Atlas database.
- **Docs & process:** README (setup, palettes, SRS details, contributions),
  `AGENTS.md` conventions, PR template.

### Md Abdulla Al Amin Shihab

- **M1 Donation** checks with 13 automated tests (PR #1) and **M5 dashboard**
  (3D fingerprint, smart scanner, session history, MongoDB statistics,
  navigation) (PR #3). Also maintains MongoDB infrastructure and seed structure,
  and merged PRs #1 and #3.

### Nayem

- **M4 Risk Zone** link and app checks, the shared URL parser/validation
  (`lib/rules/url.ts`) and scoring helpers (PR #2).

### Istiak Ashan

- **M3 Social Media Trust** checks, the shared risk-scoring service
  (`calculateRisk`, `RULE_WEIGHTS`) and dispatcher hardening, with route,
  reference and social test suites.

### Anindita Barua

- Initial repository commit (project base). Owns Conscious Panel, lessons
  and deployment per the module split.

### Efaz

- Owns global UI components, the dashboard and Three.js. Coordinate before
  changing shared visual components.

---

## Color palettes

> **Rule for everyone:** use the CSS variables — never raw hex in components.
> Need a new color? Add the token + a row in this table in the same PR.
> Text contrast ≥ 4.5:1, and meaning never by color alone (bands always
> show a text label).

### Detectify global palette — `app/globals.css`

<table>
<tr><th>Swatch</th><th>Token</th><th>Hex</th><th>Used for</th></tr>
<tr><td style="background-color:#14304E">&nbsp;</td><td><code>--navy</code></td><td><code>#14304E</code></td><td>Header, score badge, table headers</td></tr>
<tr><td style="background-color:#006D6D">&nbsp;</td><td><code>--teal</code></td><td><code>#006D6D</code></td><td>Primary buttons, focus outline</td></tr>
<tr><td style="background-color:#005454">&nbsp;</td><td><code>--teal-dark</code></td><td><code>#005454</code></td><td>Button hover, card titles</td></tr>
<tr><td style="background-color:#F2F6F8">&nbsp;</td><td><code>--bg</code></td><td><code>#F2F6F8</code></td><td>Page background</td></tr>
<tr><td style="background-color:#FFFFFF">&nbsp;</td><td><code>--card</code></td><td><code>#FFFFFF</code></td><td>Cards, inputs</td></tr>
<tr><td style="background-color:#17232E">&nbsp;</td><td><code>--ink</code></td><td><code>#17232E</code></td><td>Body text</td></tr>
<tr><td style="background-color:#46586A">&nbsp;</td><td><code>--muted</code></td><td><code>#46586A</code></td><td>Hints, meta text</td></tr>
<tr><td style="background-color:#C9D6DE">&nbsp;</td><td><code>--line</code></td><td><code>#C9D6DE</code></td><td>Borders, dividers</td></tr>
<tr><td style="background-color:#FDF3E3">&nbsp;</td><td><code>--warn-*</code></td><td><code>#FDF3E3</code> / <code>#B26A00</code></td><td>Demo banner, caution</td></tr>
<tr><td style="background-color:#FDECEA">&nbsp;</td><td><code>--danger-*</code></td><td><code>#FDECEA</code> / <code>#A42622</code></td><td>Errors, code-request warning</td></tr>
<tr><td style="background-color:#EAF5EC">&nbsp;</td><td><code>--ok-*</code></td><td><code>#EAF5EC</code> / <code>#1E7B34</code></td><td>Next-step box, correct answer</td></tr>
</table>

### M2 News palette — Chocolate & Sky Blue (`components/news/news.module.css`)

<table>
<tr><th>Swatch</th><th>Token</th><th>Hex</th><th>Used for</th></tr>
<tr><td style="background-color:#35251F">&nbsp;</td><td><code>--chocolate</code></td><td><code>#35251F</code></td><td>Headings, primary buttons, text</td></tr>
<tr><td style="background-color:#BBDCF9">&nbsp;</td><td><code>--sky</code></td><td><code>#BBDCF9</code></td><td>Supported banner, accents, hover</td></tr>
<tr><td style="background-color:#F8F7F4">&nbsp;</td><td><code>--cloud</code></td><td><code>#F8F7F4</code></td><td>Panels, page surfaces</td></tr>
<tr><td style="background-color:#E8D8C5">&nbsp;</td><td><code>--almond</code></td><td><code>#E8D8C5</code></td><td>Contradicted banner, borders, chips</td></tr>
<tr><td style="background-color:#806455">&nbsp;</td><td><code>--mocha</code></td><td><code>#806455</code></td><td>Secondary text, borders, focus</td></tr>
</table>

---

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 15 (App Router) — one app for UI + API, no separate backend |
| Language | TypeScript, strict mode |
| Validation | Zod (strict schemas, unknown keys rejected) |
| Database | MongoDB Atlas via the official Node.js driver |
| Domains | `tldts` (registrable-domain parsing) |
| Tests | Vitest (rules, service, acceptance scenarios) |
| Deployment | One Vercel project (Preview + Production env vars separately) |

---

## Quick start — every member (~5 minutes)

One-time setup so everyone's environment is identical. The repo enforces
most of it automatically: `.nvmrc` (Node 20), `.editorconfig`,
`.gitattributes` (LF everywhere), `.vscode/settings.json` + suggested
extensions (VS Code will prompt you).

**Prerequisites:** Node.js 20 LTS + npm (with nvm: `nvm install && nvm use`),
Git, GitHub access to this repo.

```bash
git clone https://github.com/aninditactg/YSSE-Hackathon_GroupA.git
cd YSSE-Hackathon_GroupA
npm install          # from package-lock.json — commit lockfile changes
npm run dev          # http://localhost:3000
```

Verify before writing code:

```bash
npm test             # acceptance scenarios must pass
npm run typecheck    # strict TypeScript, no errors
npm run build        # production build must pass
```

Demo mode needs **no `.env` file and no database** — checks run on the
built-in fictional dataset. Press **“Use sample data”** on any form
(e.g. donation sample → D1 + D2 = **50 Elevated**; listed link → **70 High**).

Optional for Mongo/pilot work: `cp .env.example .env.local`.

---

## Project structure

```
app/(public)/            Pages — / /donation /news /social /risk-zone /learn (+ P1)
app/api/checks/          POST /api/checks (dispatcher, kind: ...) · lessons · P1 stubs
components/              Shared UI — forms, ResultCard, guest dashboard, header
components/news/         M2 news components + Chocolate & Sky Blue module CSS
components/risk-zone/    M4 inspected-destination & unknowns panels (scoped CSS module)
lib/contracts/           Zod schemas + shared result/error types
lib/rules/               Pure signal rules — donation · news · social · link · app · scoring
lib/rules/url.ts         M4 shared typed URL parser/evidence sanitizer (all user links)
lib/server/              Mongo client (Al Amin) · news.service (M2) · repositories · HMAC · rate limit
lib/data/                Fictional fixtures · 33 news records · lessons & quiz · samples
scripts/seed.ts          Repeatable Mongo seed (idempotent upserts + indexes)
tests/                   Acceptance T01–T07 + tests/news/ (M2) + tests/risk-zone/ (M4)
```

---

## How scoring works

Rule set **v1** — each signal counted once per check, capped at 100,
never added across modules. Unavailable data earns **zero** points.

| Check | Signals |
|---|---|
| Donation | D1 shared number **30** · D2 story reused **20** · D3 payment pressure **10** |
| News | N1 contradicted **70** · N2 mixed **35** · N3 supported **0** *(one only)* |
| Social | S1 handle differs **25** · S2 code request **40** · S3 urgency **10** · S4 advance fee **20** |
| Link | L1 listed host **70** · L2 lookalike brand **25** · L3 shortener **10** · L4 numeric IP **15** |
| App | A1 publisher mismatch **35** · A2 unsolicited install **25** · A3 remote control **25** · A4 reviewed warning **70** |

| Score | Band | Guidance |
|---|---|---|
| 0–19 | Few signals | Check the original source before acting |
| 20–49 | Caution | Review the highlighted evidence |
| 50–69 | Elevated | Pause and verify through another channel |
| 70–100 | High | Avoid acting while unresolved |
| *no score* | Insufficient evidence | Shown without a badge — never guessed |

---

## Module M2 — Fake News Detection & Claim Verification (Md Rabbi Miah)

Branch `feature/m2-news-verification` · merged to `main`.

**Frontend** (`/news`): claim textarea with character counter, optional
source URL + publication date, Verify / Clear Input / Try an Example
(6 samples), loading skeleton, invalid-input + DB-failure retry states,
result with verdict banner, risk explanation, recommended action,
**source comparison** (date / location / number differences), up to
**3 related records**, Conscious Panel lesson link.

**Backend:** shared `POST /api/checks` (`kind:"news"`) →
`lib/server/news.service.ts` → `lib/rules/news.ts`:

1. Zod validation (claim 10–2,000 chars, http(s) URL, date format)
2. Normalization — Unicode NFC, Bengali digits → Latin (৩০ = 30),
   case/whitespace, terminal punctuation; numbers & negations preserved
3. Matching — exact normalized claim; Jaccard ≥ 0.50 related suggestions
   only; verdicts require compatible date/place/subject, active + unexpired
4. Statuses — `supported` · `contradicted` · `mixed` · `unverified` ·
   `conflicting-sources`; unknown ≠ fake; conflicting → score `null`

**Demo dataset:** 33 fictional records in `lib/data/newsReferences.ts`
(English / Bangla / Banglish · education, university, scholarship,
employment, public services, technology, financial, emergency, social
rumors · supported / contradicted / mixed / expired / conflicting pair).
Seed to Atlas with `npm run seed` (upsert by `referenceId` — re-running
never duplicates). **Try:** metro contradiction · scholarship supported ·
9-July unverified · bus-fare conflicting · বাংলা metro · Banglish admission.

**Live coverage (real search):** `GET /api/news/live?claim=…` searches the
public Google News RSS feed server-side (no API key) for real coverage of
the claim and returns up to 5 real articles. These are clearly labelled
"not reviewed" and never change the verdict or score; a keyed news API can
replace the feed behind the same route contract. Only the fixed feed host
is fetched — user-submitted URLs never are.

**Tests:** `tests/news/` covers all 15 module scenarios, live-search
parsing/dedupe/unavailable behaviour and the `/api/checks` news contract.

**Limitations:** global theme migration (Tailwind etc.) belongs to Efaz —
M2 keeps a scoped palette until then; Atlas seed execution needs real
credentials (fixture path is what tests exercise). Source URLs can now use
Nayem's shared parser (`lib/rules/url.ts`) for the same scheme/credential
rules and sanitized evidence tokens.

---

## Module M4 — Risk Zone (Nayem)

Branch `feature/m4-risk-zone` · owner Nayem · reviewer **Istiak Ashan**
(integration) · SRS LNK-01–04, APP-01–04, T04–T05.

**Frontend** (`/risk-zone`): keyboard-accessible Link / App tabs, labeled
inputs, sample + clear buttons, inline validation, focus-to-result, and a
scoped CSS module (`components/risk-zone/`) using palette tokens only.

- **Link:** pasted URLs render as inert text; the result shows the actual
  host, readable registrable domain, ASCII/punycode host, transport and the
  warning reasons. Query strings, fragments and credentials are stripped from
  every evidence token.
- **App:** platform, claimed publisher, install source, optional package ID /
  store URL / user-reported permissions plus unsolicited-install and
  remote-control questions. The result lists what remains unknown, and a
  clickable official listing appears **only** when it comes from the reviewed
  directory. The file is never downloaded, installed or scanned.

**Backend:** `POST /api/checks` (`kind: "link" | "app"`) → repositories →
pure rules in `lib/rules/link.ts` and `lib/rules/app.ts`. Nothing fetches,
expands a redirect, or accepts an executable upload. Unknown hosts with no
flags and unknown apps with no observed behaviour return `null` (Insufficient
evidence), never a guessed number.

**Shared URL helper** (`lib/rules/url.ts`) — one typed parser for every
user-supplied link:

```ts
import { parseSubmittedUrl, extractSubmittedUrls } from "../lib/rules/url";

const link = parseSubmittedUrl(raw); // throws UrlValidationError
link.safeDisplayUrl;  // "https://offer.example/scholarship" (query/fragment gone)
link.hostname;        // ASCII host, no credentials/port
extractSubmittedUrls(message); // inert tokens for Social / News, never opened
```

Used by the Link rules, the App store-URL check, and offered to Rabbi
(News source URL) and Istiak (Social profile URL / extracted message links).
`lib/rules/link.ts` re-exports `parseLink` and `LinkValidationError` so
existing imports keep working.

**Fixtures** (all fictional; stable IDs also written by `npm run seed`):

| ID | Record | Demonstrates |
|---|---|---|
| `M4-LINK-01` | `offer.example` | L1 = 70 (High) |
| `M4-LINK-02` | `bit.ly` etc. | L3 = 10, destination unresolved |
| `M4-LINK-03` | protected labels (`bkash`, `nagad`, `facebook`) | L2 = 25 lookalike |
| `M4-LINK-04` | approved domains (`bkash.com` …) | 0, explicitly *not* a safety verdict |
| `M4-APP-01` | CampusAid reviewed listing | Publisher / package comparison |
| `M4-APP-02` | different publisher + unsolicited installer | A1 + A2 = 60 (Elevated) |
| `M4-APP-03` | `com.example.fakewallet` | A4 = 70 |

**Tests:** `tests/risk-zone/link.test.ts` (10) and `tests/risk-zone/app.test.ts`
(6) cover the parser, every L1–L4 / A1–A4 signal, the 400/error paths, redacted
evidence, and a `fetch` spy that fails the test if *any* submitted host is
contacted. All 60 project tests pass; `npm run typecheck` passes.

**Handoff / PR notes:** routes `/risk-zone`; fixture IDs above; screenshots
to be attached at 360 px and 1,280 px from preview. Istiak reproduces the
warning (listed host / publisher mismatch) and the benign-unknown case
(unknown host / unknown app) before sign-off. Node runtime only; no secrets
or user inputs in logs/responses.

---

## API contract

```http
POST /api/checks
{ "kind": "news", "claim": "Metro rail services in Dhaka will stop completely from Monday" }

200 →
{ "kind": "news", "verificationStatus": "contradicted", "score": 70, "band": "high",
  "coverage": "full",
  "signals": [{ "id": "N1", "points": 70, "reason": "A reviewed reference contradicts this claim." }],
  "skipped": [], "ruleVersion": "v1", "referenceDate": "2026-12-18",
  "relatedClaims": [], "action": "Do not rely on this claim. Open the reviewed source to see why.",
  "lesson": "check-news-claims" }
```

Errors: `400` validation · `413` > 16 KiB · `429` rate limited
(20/min, `Retry-After`) · `503` verification unavailable. Responses are
`no-store` and never echo raw submitted evidence.

---

## With MongoDB Atlas (pilot)

Set variables from `.env.example` in Vercel (Preview ≠ Production),
then `npm run seed`. `lib/server/repositories.ts` switches automatically:
no `MONGODB_URI` → fixtures; configured → Atlas `references`/`campaigns`.
Database failure returns **503** — never a clean verdict.

| Variable | Purpose |
|---|---|
| `MONGODB_URI` / `MONGODB_DB` | Server-only Atlas connection |
| `MATCH_HMAC_KEY` | HMAC key for payment-number digests |
| `RATE_LIMIT_KEY` | HMAC key for rate-limit buckets |
| `DEMO_MODE` | `true` = fictional demo, reporting disabled |
| `AUTH_SECRET` | P1 session secret (not used in P0) |

---

## Roadmap (SRS priorities)

| Priority | Scope |
|---|---|
| **P0 · Demo** | Five checks, shared result view, reference library, guest dashboard, Conscious Panel — *this release* |
| **P1 · Pilot** | Sign-in, private saved results, reports + moderation + appeals, bilingual UI — required before public reports |
| **P2 · Extension** | Image similarity, OCR, vetted feeds, change alerts — each needs its own privacy/accuracy review |
| Excluded | Payments, auto-takedowns, person blacklists, live scraping, running APKs, "truth" claims |

---

## Requirements in detail (from SRS v1.0)

Source of truth: **Detectify Software Requirements Specification v1.0
(18 Dec 2026)**. “Shall” = testable requirement; **P0 applies** unless a
feature is marked P1/P2. Thresholds below are the v1 starting defaults —
change them only via a versioned update here + code + tests together.

### Screens, routes & access (SRS §02)

| Route | Task | Access |
|---|---|---|
| `/` | Five check options, sample result, reference-data scope | Everyone |
| `/donation` | Appeal + payment reference | Everyone |
| `/news` | Claim vs reviewed fact checks | Everyone |
| `/social` | Profile claim + one specific message | Everyone |
| `/risk-zone` | Link / App tabs | Everyone |
| `/learn` | Conscious Panel scenarios + lessons | Everyone |
| `/history` | Open, rerun or delete saved results | Owner · P1 |
| `/reports` | Submit concern, follow case, appeal | Member · P1 |
| `/admin` | Review cases, manage references | Moderator · P1 |

UX rules: compact mobile menu, labeled inputs, sample-data button, one
primary action; result appears inline, focus moves to its heading, form
stays editable; **Clear** wipes input + result. Guests see session counts
in memory; members (P1) see only their own saves; inconclusive results
are excluded from risk-band totals. Moderators see case evidence only;
only an administrator grants moderator access — enforced server-side.

### Success criteria (SRS §01.3)

- Release candidate passes **every P0 scenario** in the acceptance matrix
- ≥ 4 of 5 first-time testers complete a check unaided and can explain
  *risk signal ≠ verified fact*
- Small curated dataset is enough — its **size and date stay visible**

### Matching defaults for v1 (SRS §15)

| Rule | Default |
|---|---|
| D2 story reuse | Unicode/whitespace normalized, 3-word sequence sets, ≥ 10 words/story, Jaccard ≥ **0.80** |
| Related news | Jaccard ≥ **0.50** — suggestions only, never a verdict |
| L2 lookalike | One-character edit from a protected label of ≥ 5 chars, approved domains excluded |

### Data model (MongoDB Atlas, SRS §11)

Separate preview/production databases; UTC timestamps; opaque client IDs.

| Collection | Key fields | Constraint |
|---|---|---|
| `references` | kind, matchKey, finding, evidenceUrl, reviewerId, status, reviewedAt, expiresAt | Index kind+matchKey+status; expired excluded on read |
| `campaigns` | campaignId, beneficiaryKey, paymentHmac, storyTokens, sharedCollector | Unique campaignId; index paymentHmac |
| `lessons` | slug, locale, tags, scenario, choices, explanation | Unique slug+locale |
| `users` · P1 | providerSubject, role, locale | Unique providerSubject |
| `history` · P1 | ownerId, kind, score, codes, ruleVersion, expiresAt | TTL 30 days (from `expiresAt`) |
| `reports` · P1 | reporterId, targetKey, category, state, reviewerId, revision | Unique active reporter+target; 90 days after closure |
| `audit` · P1 | actorId, caseId, action, reasonCode, time | Case+time; TTL 180 days |
| `limits` | bucketKey (HMAC), count, expiresAt | Unique bucketKey + TTL |

Payment matching uses **HMAC-SHA-256** with a server-held, versioned key.
Raw numbers never enter history, logs or reports. Saved snapshots omit
raw inputs; rerun = fresh form, evidence re-entered by the user.

### Non-functional targets (SRS §12 — to measure, not claimed results)

| ID | Target |
|---|---|
| NFR-01 | 95% of 100 warm checks < 2 s (500 fixtures, 10 concurrent) in preview |
| NFR-02 | Keyboard-only at 360px & 1280px; visible focus; 4.5:1 contrast; never color alone |
| NFR-03 | JSON ≤ 16 KiB; unknown keys / nested operators / markup rejected |
| NFR-04 | 20 checks/min per client bucket; 5 reports/member/hour; `Retry-After` on 429 |
| NFR-05 | Private results `no-store`; logs hold request ID, duration, module, error code only |
| NFR-06 | P1: established session library, HttpOnly secure cookies, same-origin writes, deny-by-default roles |
| NFR-07 | Dependency failure never returns a clean verdict — retry offered, untrusted text escaped |
| NFR-08 | Unicode preserved; EN/Bangla/Banglish tested; UI strings in dictionaries |

Never infer fraud from geography, religion, gender, language, income or
follower count. One complaint contributes **zero** points.

### Acceptance matrix (SRS §14, summary)

| Tests | Covers | Expected |
|---|---|---|
| T01 | Donation D1+D2, collector suppression | 50 Elevated → 20 Caution |
| T02 | News exact / changed date / conflicting | 70 High, then two nulls |
| T03 | Social mismatch + OTP, safety warning | 75 High; warning ≠ S2 |
| T04 | Link listed / short / malformed | 70 · 10 unresolved · 400 |
| T05 | App publisher mismatch + installer | 60 Elevated; incomplete form rejected |
| T06 | Score boundaries 0…130 + null | Inclusive bands, cap 100 |
| T07 | Quiz first-attempt + restart | Stays 4/5 until restart |
| T08–T09 | Keyboard/mobile UX; DB down + quota | Focus reset works; 503 then 429, clean logs |
| T10–T11 · P1 | Cross-user access, duplicate reports, reversal | 404, one open case, audit kept |

Evaluation: 10 unseen fictional examples per module (incl. benign
lookalikes); report false alarms / missed warnings / inconclusive
separately — fixture performance is never real-world accuracy.

---

## Three-minute demo script

| Time | Beat |
|---|---|
| 0:00–0:50 | Paste the donation sample — expand D1 + D2 behind 50 points; show a documented collector removing D1 |
| 0:50–1:40 | Change the news claim date → verdict disappears (Unverified); open the scholarship message, point at the code request |
| 1:40–3:00 | Listed link vs unknown host, fake-publisher app, then one Conscious Panel question |

---

## Safety & privacy rules (never regress)

- Submitted links are **never fetched** — parsing only; user links render as inert text
- Payment numbers compared as **HMAC-SHA-256 digests**; raw numbers never logged, stored or echoed
- 16 KiB request limit, strict schemas, `no-store` responses, rate limiting
- Guest inputs are processed and discarded — nothing raw is persisted or logged
- Only reviewed-source URLs are clickable; errors never leak internals

---

## Contributing

```bash
git checkout -b feature/<your-name>-<task>   # never commit straight to main
# work in your module only — see Team table
npm run typecheck && npm test && npm run build
git push -u origin feature/<your-name>-<task>   # then open a PR (template applies)
```

Keep `main` deployable at all times. If you change setup, scoring or
palette — update this README in the same PR.

---

<div align="center">

**Detectify** · Rule set v1 · Reference date 2026-12-18
*All records shown in demo mode are fictional.*

</div>
