# FoundrReach

**Discover founders. Build connections. Get opportunities.**

**FoundrReach** is an AI-powered founder discovery, candidate-to-founder compatibility ranking, and grounded cold-outreach workspace built for exploring Indian startups—without fabricated contacts, hallucinated personalization claims, or paid LLM API dependencies.

- **Live Demo Deployment:** [`https://foundrreach.vercel.app`](https://foundrreach.vercel.app) *(zero credentials required—click **Open Demo Workspace**)*
- **Product Methodology (Google-Doc Ready):** [`docs/METHODOLOGY.md`](./docs/METHODOLOGY.md)
- **Interactive Walkthrough Guide:** [`docs/DEMO_GUIDE.md`](./docs/DEMO_GUIDE.md)
- **Final Submission Checklist:** [`FINAL_SUBMISSION_CHECKLIST.md`](./FINAL_SUBMISSION_CHECKLIST.md)

| Metric | Verified Value |
| :--- | :--- |
| **Researched Indian Startups** | **28 startups** across **5** major tech hubs (`Bengaluru`, `Delhi NCR`, `Mumbai`, `Chennai`, `Hyderabad`) |
| **Verified Founder Records** | **46 founders** (`30` `Official Bio` links, `12` `Public Company Contact Only`, zero guessed personal emails) |
| **Inference & LLM API Cost** | **$0.00/mo** (`Xenova/all-MiniLM-L6-v2` local embeddings + deterministic TF-IDF fallback + rule-based parsing) |
| **Automated QA & Security Suite** | **18** Vitest suites / **77** passing tests (`lint`, `typecheck`, `seed:check`, `next build` verified) |

---

## Table of Contents

1. [End-to-End Product Workflow](#1-end-to-end-product-workflow)
2. [System Architecture & Codebase Map](#2-system-architecture--codebase-map)
3. [Database Schema & Dual-Mode Persistence](#3-database-schema--dual-mode-persistence)
4. [AI Matching, Resume Parsing & Anti-Hallucination Design](#4-ai-matching-resume-parsing--anti-hallucination-design)
5. [Data Sourcing & Email Cost Model](#5-data-sourcing--email-cost-model)
6. [Security Guardrails & Safety Boundary](#6-security-guardrails--safety-boundary)
7. [Tech Stack](#7-tech-stack)
8. [Quick Start, Demo Login & Cloud Setup](#8-quick-start-demo-login--cloud-setup)
9. [Verification Scripts & Documentation Index](#9-verification-scripts--documentation-index)
10. [Demo Mode & Known Limitations](#10-demo-mode--known-limitations)

---

## 1. End-to-End Product Workflow

Inspired by the institutional networking loop of Mapped (`mpped.com`) and modern job-search outreach tools (`NextCoffee.ai`, `The Anti Job Board`, `ApplyOps`, `HumanInbox`), FoundrReach turns a candidate's verified background into high-signal startup outreach across six connected stages:

| Stage | Route(s) | Key Capabilities |
| :--- | :--- | :--- |
| **1. Auth & Onboarding** | `/login`, `/signup`, `/onboarding`, `/profile` | One-click **Demo Mode** or Supabase Auth, `.pdf`/`.docx`/`.txt` resume upload (`<= 5 MB` + binary magic-byte validation), pre-save editable **ResumeConfirmationPanel**, manual role/city/experience editing, and 8-section **Profile Completion** tracking (`0–100%`). |
| **2. Startup & Founder Discovery** | `/startups`, `/startups/[id]`, `/founders`, `/founders/[id]` | 5-facet filtering (`search`, `industry`, `location`, `stage`, `technology`), verification badges, explicit `Unavailable` (`null`) transparency, bookmark toggles, inline company provenance, and user-added custom startup CRUD (`POST`/`PATCH`/`DELETE`). |
| **3. Hybrid AI Ranking** | `/recommendations`, `/settings` | Ranks all founders across configurable weights (`50%` semantic, `25%` skills, `15%` industry/interest, `10%` location/career), showing compatibility categories (`Strong Match`, `Good Fit`, `Moderate Fit`, `Low Compatibility`), matching skills, shared interests, and itemized evidence. |
| **4. Grounded Email Studio** | `/email-studio` | Drafts `Professional`, `Friendly`, or `Direct` emails grounded strictly in verified facts shown in **Transparent Personalization Facts**, runs syntax + DNS MX checks, and test-sends safely to `TEST_EMAIL_TO` or Simulated Outbox (`HTTP 403` real-founder block). |
| **5. Outreach CRM** | `/outreach` | Tracks `7` explicit statuses (`Saved`, `Draft`, `Ready for review`, `Test sent`, `Follow-up planned`, manual `Replied`, `Archived`), diff-logged activity timelines, follow-up dates, notes, and per-founder Email History. |
| **6. Workspace Analytics** | `/dashboard`, `/data-sourcing` | Live active-record KPIs (`Total Startups`, `Total Founders`, `Recommended Founders`, `Saved Founders`, `Draft Emails`, `Test Sends`), Match Distribution & Sector Coverage Recharts, recent events, and transparent dataset/cost tables. |

---

## 2. System Architecture & Codebase Map

FoundrReach uses Next.js App Router (`app/`) with API Route Handlers (`app/api/*`) backed by a repository adapter (`lib/database/repository.ts`) that routes identically between **Supabase PostgreSQL + RLS** and **Zero-Credential Demo Mode**:

```mermaid
flowchart TD
    UI["Next.js App Router UI\n(AppShell + FoundrReachProvider)"] -->|"Fetch / Mutate JSON"| API["Route Handlers\n(/api/profile, /api/startups, /api/match, /api/email/*, /api/outreach)"]
    API -->|"Auth + Session Check"| AUTH["lib/auth/session.ts\ngetServerAuthUser() / requireAuthInLiveMode()"]
    API -->|"Schema + Protocol Validation"| ZOD["lib/validation/schemas.ts\nZod 4 + httpUrlSchema"]
    ZOD --> REPO["Unified Repository Adapter\nlib/database/repository.ts"]

    REPO -->|"Live Mode (Supabase Configured)"| SB["Supabase PostgreSQL + RLS\nlib/database/supabase-client.ts"]
    REPO -->|"Demo Mode (Zero Credentials)"| DEMO["Worker-Safe Demo Store + Browser Cache\nlib/database/demo-store.ts + localStorage"]

    API --> PARSE["Resume Parser (In-Memory)\nunpdf + mammoth + 66-Skill Catalog"]
    API --> MATCH["Hybrid Scorer\nall-MiniLM-L6-v2 (LRU Cached) -> TF-IDF Fallback"]
    API --> EMAIL["Grounded Email Studio + Safety Gate\nlib/ai/email-generator.ts + lib/email/test-sender.ts"]

    EMAIL -->|"SMTP + TEST_EMAIL_TO Configured"| SMTP["Nodemailer SMTP\n(Self-Addressed Only)"]
    EMAIL -->|"Default / Unconfigured SMTP"| OUTBOX["Simulated (Demo Outbox)\nStored Audit Record"]
    EMAIL -->|"Directory / Non-Allowlisted Email"| BLOCK["HTTP 403 Safety Block"]
```

### Repository Directory Layout

```text
FoundrReach/
├── app/
│   ├── page.tsx                         # Public landing page (Open Demo Workspace, anchors & dataset stats)
│   ├── layout.tsx, globals.css          # Root layout, Google fonts, Tailwind CSS design tokens
│   ├── error.tsx, not-found.tsx         # Global error boundary (reset handler) and 404 route
│   ├── (auth)/                          # /login and /signup (AuthForm with open-redirect guard)
│   ├── (app)/                           # Auth-protected workspace (redirects unauthenticated requests to /login)
│   │   ├── layout.tsx, loading.tsx      # ProtectedAppLayout + route-level skeleton fallback
│   │   ├── dashboard/page.tsx           # 6 active-record KPIs, pipeline summary, Recharts charts, recent timeline
│   │   ├── onboarding/page.tsx          # 3-step onboarding wizard + resume extraction review flow
│   │   ├── profile/page.tsx             # Candidate profile editor + completion tracking
│   │   ├── startups/page.tsx            # 5-facet startup directory + add custom startup modal
│   │   ├── startups/[id]/page.tsx       # Startup provenance, tech stack, founder links, custom Edit/Delete
│   │   ├── founders/page.tsx            # Founder directory, bookmarks, Saved/Email toggles
│   │   ├── founders/[id]/page.tsx       # Verified founder profile, match breakdown, email research & MX panel
│   │   ├── recommendations/page.tsx     # AI hybrid match ranking, inline weight tuning & itemized evidence
│   │   ├── email-studio/page.tsx        # Grounded email editor/preview, Transparent Facts, MX & safe test send
│   │   ├── outreach/page.tsx            # 7-status CRM pipeline, timelines, follow-up dates, notes & history
│   │   ├── data-sourcing/page.tsx       # Dataset audit & USD cost model comparison table
│   │   └── settings/page.tsx            # Weight tuning, word targets, local embeddings switch & Demo Reset
│   └── api/
│       ├── auth/{demo,login,logout,session,signup}/route.ts
│       ├── email/{drafts,generate,research,send-test,verify}/route.ts
│       ├── health/route.ts
│       ├── match/route.ts
│       ├── outreach/route.ts
│       ├── profile/route.ts
│       ├── resume/parse/route.ts
│       ├── settings/route.ts
│       └── startups/route.ts
├── components/
│   ├── layout/{app-shell,brand-logo}.tsx # Sidebar nav, responsive mobile drawer, mode/engine indicators
│   └── ui/                              # Radix/Tailwind UI kit (dialog, confirm-dialog, dropdown-menu, tabs, toast, tooltip, skeleton, empty-state, etc.)
├── features/
│   ├── auth/{auth-form,demo-launch-button}.tsx
│   ├── founders/{email-research-panel,founder-card}.tsx
│   └── profile/{profile-completion-card,profile-editor,resume-confirmation-panel,resume-uploader}.tsx
├── hooks/
│   └── use-foundrreach.tsx              # Client workspace context provider & browser Demo Mode cache
├── lib/
│   ├── ai/
│   │   ├── embeddings.ts                # Transformers.js batch pipeline (all-MiniLM-L6-v2) + 500-entry LRU cache
│   │   └── email-generator.ts           # Deterministic tone drafting, word targets & boundary overlap checks
│   ├── auth/session.ts                  # Server auth resolver, live-mode 401 guard, secure cookie config
│   ├── database/
│   │   ├── repository.ts                # Unified Live Supabase <-> Demo Store adapter (strict error throwing)
│   │   ├── supabase-client.ts           # SSR & browser Supabase clients + configuration detection
│   │   └── demo-store.ts                # Server Demo Mode persistence (.foundrreach-demo-store.json / tmpdir in tests)
│   ├── email/
│   │   ├── verifier.ts                  # Email syntax check, role/disposable detection & DNS resolveMx() lookup
│   │   └── test-sender.ts               # Dynamic directory 403 block, TEST_EMAIL_TO allowlist & Nodemailer/Outbox
│   ├── parsing/resume-parser.ts         # PDF (unpdf), DOCX (mammoth), TXT parser & 66-skill catalog
│   ├── scoring/
│   │   ├── matcher.ts                   # Hybrid weighted compatibility ranker & evidence generator
│   │   ├── tfidf.ts                     # Deterministic IDF-weighted TF-IDF cosine engine + synonyms
│   │   └── categories.ts                # Threshold labels (Strong Match .. Low Compatibility)
│   └── validation/
│       ├── schemas.ts                   # Zod 4 schemas + strict http(s) URL XSS guard
│       └── profile-completion.ts        # 8-section checklist completeness calculator
├── data/
│   ├── startups.ts                      # 28 curated Indian startups
│   ├── founders.ts                      # 46 verified founder profiles
│   ├── demo-profile.ts                  # Sample candidate profile for zero-config evaluation
│   ├── demo-seed.ts                     # Isolated 2 synthetic demo startups & 2 demo founders
│   └── source-attribution.json          # Machine-readable provenance export (npm run seed:attribution)
├── supabase/migrations/
│   ├── 001_initial_schema.sql           # Core relational schema, constraints, indexes & base RLS
│   ├── 002_phase2_schema_alignment.sql  # Normalized alignment, provenance columns, triggers & analytics indexes
│   └── 003_phase4_custom_startup_delete_rls.sql # Creator update/delete RLS for user-added startups & founders
├── scripts/                             # verify-seed.ts, seed-supabase.ts, import-dataset.ts
├── docs/                                # METHODOLOGY.md, ARCHITECTURE.md, DATABASE_SOURCING.md, SETUP.md, DEMO_GUIDE.md
├── tests/                               # 18 Vitest unit, API route, security & React UI test suites (+ setup.ts)
└── types/index.ts                       # Shared domain, API & scoring TypeScript definitions
```

---

## 3. Database Schema & Dual-Mode Persistence

- **Relational PostgreSQL Schema (`supabase/migrations/`):**
  1. [`001_initial_schema.sql`](./supabase/migrations/001_initial_schema.sql): Initial schema, check constraints, and Row-Level Security (`user_profiles`, `startups`, `founders`, `email_drafts`, `test_email_outbox`, `outreach_records`, `founder_email_research`, `user_settings`).
  2. [`002_phase2_schema_alignment.sql`](./supabase/migrations/002_phase2_schema_alignment.sql): Adds normalized `profiles`, `matches`, `saved_founders`, and `outreach_events` tables, adds `verification_status` / `is_demo_data` columns, enforces `http(s)` URL checks, `updated_at` triggers, and composite indexes.
  3. [`003_phase4_custom_startup_delete_rls.sql`](./supabase/migrations/003_phase4_custom_startup_delete_rls.sql): Enables creator `UPDATE` / `DELETE` RLS policies scoped strictly to non-seed custom startups (`created_by = auth.uid() and is_sample_seed = false`).
- **Strict Live-Mode Error Propagation:** In Live Supabase Mode, all repository reads verify `.error` on every database query and throw explicit errors rather than silently falling back to static starter data.
- **Zero-Credential Demo Mode:** Automatically activates when Supabase keys are omitted (or `NEXT_PUBLIC_APP_MODE=demo`), signing sessions via the `foundrreach_demo_session` cookie and persisting workspace edits across server store (`.foundrreach-demo-store.json` locally / worker-isolated `os.tmpdir()` under Vitest) paired with client `localStorage` (`foundrreach_demo_workspace_v1`).

---

## 4. AI Matching, Resume Parsing & Anti-Hallucination Design

- **Evidence-Only Resume Extraction (`lib/parsing/resume-parser.ts`):**
  - Validates file extension, declared MIME type, `<= 5 MB` size *before* buffering bytes into memory, and binary headers (`%PDF` for PDFs, `PK` archive header for DOCX).
  - Extracts text via `unpdf` / `mammoth` and matches skills against the `66`-skill `KNOWN_SKILLS_CATALOG` using boundary-safe `hasSkillMention()` (preventing words like `"React"`, `"MongoDB"`, or `"Google"` from falsely extracting `"C"` or `"Go"`).
  - Never saves automatically: extracted identity, education, skills, experience, and projects open in [`ResumeConfirmationPanel`](./features/profile/resume-confirmation-panel.tsx) with explicit uncertainty flags and raw text inspection.
- **Hybrid Ranking Without Score Inflation (`lib/scoring/matcher.ts`):**
  - **50% Semantic Similarity:** Quantized `Xenova/all-MiniLM-L6-v2` embeddings via `@huggingface/transformers` (batched `16` docs/chunk, 500-entry model-scoped LRU cache, 8s timeout), falling back automatically to deterministic IDF-weighted **TF-IDF cosine similarity** (`lib/scoring/tfidf.ts`) with domain synonyms (`nextjs` -> `next.js`, `bangalore` -> `bengaluru`, etc.) when offline or deployed on serverless bundles (`outputFileTracingExcludes` strips `onnxruntime-node`).
  - **25% Skill Overlap + 15% Industry & Interest + 10% Location & Career Fit:** Weights normalize dynamically to `1.0`, scores stay strictly raw (`0–100%`), and role alignment uses tokenized word checks so generic words (e.g., `"product"`) never falsely claim `"Product Manager"` alignment.
- **Fact-Checked Cold Email Studio (`lib/ai/email-generator.ts`):**
  - Uses word-boundary checks (`hasBoundaryMatch`, `>= 3` chars) for `Shared Alma Mater` and `Shared Prior Organization` (preventing false `"NIT"`/`"MIT"` substring hits inside words like `"community"` or `"Limited"`).
  - Respects `preferredWordTarget` settings (`<= 95` concise vs. `>= 135` detailed project elaboration) and renders every referenced datum in **Transparent Personalization Facts** (switching to a clearly flagged placeholder fallback draft when user background is empty).

---

## 5. Data Sourcing & Email Cost Model

- **Curated Dataset Integrity ([`docs/DATABASE_SOURCING.md`](./docs/DATABASE_SOURCING.md)):**
  - Every startup and founder was compiled from public official company sites, careers/contact pages, accelerator portfolios (e.g., YC), and verified bio disclosures (`dataLastChecked: 2026-12-06`).
  - Unknown personal founder emails (`34/46`) and unverified bio URLs (`16/46`) remain `null` (**`Unavailable`**), while `12` public team/careers addresses are explicitly labeled **`Public Company Contact Only`**.
  - Synthetic demo records (`2 startups`, `2 founders`) are strictly isolated in [`data/demo-seed.ts`](./data/demo-seed.ts).
- **Separated Cost Per 1,000 Founders (USD, Verified 6 Dec 2026 — full math in [`docs/METHODOLOGY.md`](./docs/METHODOLOGY.md)):**
  - **MVP Built-In Pipeline:** **$0.00 Discovery** + **$0.00 Syntax/DNS MX** (`~50–65 hrs` manual public research; MX checks do not prove mailbox existence).
  - **Best-Value Commercial Stack:** **Hunter.io Starter** Discovery (`$24.50 USD` amortized monthly / `$17.00` annual; `$49.00` upfront for 2,000 credits) + **NeverBounce PAYG** Verification (`$8.00 USD` per 1,000 checks) = **`~$32.50 USD` amortized** (`$57.00 USD` single-month cash outlay).

---

## 6. Security Guardrails & Safety Boundary

| Threat / Boundary | Implemented Enforcement |
| :--- | :--- |
| **Sending to Real Founders** | `executeSafeTestSend()` (`lib/email/test-sender.ts`) rejects any email matching seeded, researched, or custom directory records with **HTTP `403`**. |
| **Unrestricted SMTP Sending** | Real Nodemailer delivery requires `SMTP_*` + `TEST_EMAIL_TO` and matches `TEST_EMAIL_TO` strictly. Server ignores client-spoofed `demoProfileEmail`, strips CR/LF email header breaks (`stripHeaderBreaks`), and uses **Simulated Outbox** when SMTP is unconfigured. |
| **Live-Mode Auth & Demo Spoofing** | `requireAuthInLiveMode()` enforces HTTP `401` across all data/AI APIs (including `GET /api/startups`). `getServerAuthUser()` ignores demo cookies and `POST /api/auth/demo` returns `403` whenever Supabase Auth is active. |
| **Stored XSS via Links** | `httpUrlSchema` (`lib/validation/schemas.ts`) rejects `javascript:`, `data:`, and `vbscript:` URLs across projects, email research, and custom startup forms. |
| **Open Redirects & Cookies** | `AuthForm` sanitizes `?next=` targets via `sanitizeNextPath()`; session cookies enforce `HttpOnly`, `SameSite=Lax`, and production `Secure`. |
| **Info Leakage & Headers** | Unauthenticated `GET /api/health` hides internal diagnostics; `next.config.ts` sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, and `Permissions-Policy`. |

---

## 7. Tech Stack

- **Core App & UI:** Next.js `^16.5.0` (App Router + Turbopack), React `^19.3.1`, TypeScript `^5.9.3` (`strict`), Tailwind CSS `^3.4.19`, Radix UI (`dialog`, `dropdown-menu`, `label`, `select`, `switch`, `tabs`, `tooltip`), Lucide React, Recharts `^3.11.3`
- **Parsing & AI/NLP:** `@huggingface/transformers` (`^4.3.2` — `Xenova/all-MiniLM-L6-v2`), custom TF-IDF engine, `unpdf` (`^2.2.3`), `mammoth` (`^1.13.1`), Zod `^4.3.6`
- **Data, Auth & Email:** Supabase (`@supabase/supabase-js ^2.120.0`, `@supabase/ssr ^0.12.7`), Node `dns.resolveMx()`, Nodemailer `^10.6.3`
- **Testing & Hosting:** Vitest `^4.1.0` + React Testing Library (`^16.3.2`) + `jsdom`, ESLint `^9.39.4`, Vercel Production

---

## 8. Quick Start, Demo Login & Cloud Setup

### Local Quick Start (Zero Credentials)

```bash
npm install
npm run dev
```

Open `http://localhost:3000` (or [`https://foundrreach.vercel.app`](https://foundrreach.vercel.app)):
- **One-Click Demo Access:** Click **Open Demo Workspace** (landing hero), **Launch Demo** (header), or **Continue in Demo Mode** on `/login` or `/signup`.
- **Preloaded Demo Persona:** Logs into cookie session `foundrreach_demo_session` with `Aarav Sharma (Sample Demo Profile)` (`demo-applicant@foundrreach.local`, `IIT Bombay`).
- **Demo Reset:** Reset both client and server demo workspace state anytime from **Settings -> Reset Demo State**.

### Optional Supabase Live DB & Vercel Deployment

Full instructions are documented in [`docs/SETUP.md`](./docs/SETUP.md) and [`.env.example`](./.env.example):
1. Execute SQL migrations in Supabase SQL Editor **in exact order**: [`001_initial_schema.sql`](./supabase/migrations/001_initial_schema.sql) -> [`002_phase2_schema_alignment.sql`](./supabase/migrations/002_phase2_schema_alignment.sql) -> [`003_phase4_custom_startup_delete_rls.sql`](./supabase/migrations/003_phase4_custom_startup_delete_rls.sql).
2. Configure `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, optional `TEST_EMAIL_TO` + `SMTP_*`, and `FOUNDRREACH_ENABLE_LOCAL_EMBEDDINGS=false` on serverless Vercel hosts.
3. Seed the researched dataset:
   ```bash
   node --experimental-strip-types scripts/seed-supabase.ts
   ```
4. Deploy with [`vercel.json`](./vercel.json):
   ```bash
   vercel deploy --prod
   ```

---

## 9. Verification Scripts & Documentation Index

### Quality Commands

```bash
npm run lint              # ESLint validation across app, lib, components, and tests
npm run typecheck         # TypeScript strict check (tsc --noEmit)
npm run test              # 18 Vitest suites (77 tests: security, API routes, AI, DB & UI)
npm run seed:check        # Validates 28 researched startups, 46 founders & 2 demo fixtures
npm run seed:attribution  # Exports verified dataset provenance to data/source-attribution.json
npm run build             # Production Next.js 16.5.0 App Router build
```

### Documentation Suite

| Document | Description |
| :--- | :--- |
| [`docs/METHODOLOGY.md`](./docs/METHODOLOGY.md) | 9-section assignment narrative, `mpped.com` & peer tool benchmark, December 2026 USD costs per 1,000 founders |
| [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) | Component flow, route guards, dual repository adapter, and AI/email dispatch pipelines |
| [`docs/DATABASE_SOURCING.md`](./docs/DATABASE_SOURCING.md) | Verification rules, null-for-unknown policy, `demo-seed.ts` segregation & 28-company inventory |
| [`docs/SETUP.md`](./docs/SETUP.md) | Environment keys, ordered SQL migrations, seed CLI scripts & Vercel setup |
| [`docs/DEMO_GUIDE.md`](./docs/DEMO_GUIDE.md) | End-to-end walkthrough of all pages, filters, facts panel, safe sending & CRM workflows |
| [`FINAL_SUBMISSION_CHECKLIST.md`](./FINAL_SUBMISSION_CHECKLIST.md) | Complete Proofr deliverable checklist, automated QA status & remaining optional setup |

---

## 10. Demo Mode & Known Limitations

- **Demo Persistence Scope:** Without Supabase credentials, Demo Auth uses the `foundrreach_demo_session` cookie while workspace mutations persist in server store (`.foundrreach-demo-store.json` locally) and browser `localStorage` (`foundrreach_demo_workspace_v1`), remaining device/instance-local unless connected to Supabase PostgreSQL.
- **Contact Coverage & MX Scope:** `34/46` founders stay marked `Unavailable` to avoid guessing unverified addresses. Built-in `dns.resolveMx()` validates mail exchangers only—it does not verify individual inbox deliverability without third-party SMTP verifiers.
- **No Uncontrolled Real Outreach:** Outbound SMTP delivery is hard-locked to `TEST_EMAIL_TO`, and outreach statuses like `Replied (Manual)` are updated explicitly by the user rather than automated inbox polling or tracking pixels.
- **Serverless Embedding Runtime:** `next.config.ts` excludes `onnxruntime-node` from Vercel serverless bundles (`outputFileTracingExcludes`), so Vercel production deploys use the deterministic TF-IDF engine automatically while local Node runs full `Xenova/all-MiniLM-L6-v2` inference.
