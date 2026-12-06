# FoundrReach

**FoundrReach** is an AI-powered founder discovery, candidate-to-founder matching, and grounded cold-outreach workspace built for discovering early-stage and growth-stage startup leaders across India — without fabricated contacts, hallucinated claims, or external LLM API fees.

---

## Core Capabilities

- **Dual-Mode Architecture (Demo + Supabase Live):** Launch immediately in zero-credential **Demo Mode** (cookie auth session `foundrreach_demo_session` paired with server in-memory / `.foundrreach-demo-store.json` and browser `localStorage` persistence), or connect **Supabase PostgreSQL + Auth** with Row-Level Security (RLS) via [`supabase/migrations/`](./supabase/migrations/) (`001`–`003`).
- **Verified Onboarding & Resume Parsing (`/onboarding`, `/profile`):** Extract text from **PDF** (`unpdf`), **DOCX** (`mammoth`), and **TXT** resumes against a 66-skill technical catalog (`KNOWN_SKILLS_CATALOG`), inspect and edit extracted facts in `ResumeConfirmationPanel` before saving, and track completeness via `computeProfileCompletion()`.
- **Researched Indian Startup & Founder Directory (`/startups`, `/startups/[id]`, `/founders`, `/founders/[id]`):** Browse **28** researched Indian startups and **46** founders across **5** major tech hubs (`Bengaluru`, `Delhi NCR`, `Mumbai`, `Chennai`, `Hyderabad`), filter by search/industry/location/stage/technology, manage custom user-added startups (`POST`/`PATCH`/`DELETE`), and inspect explicit source citations. Unknown emails (**34/46**) and public bios (**16/46**) remain strictly `null` (`Unavailable`).
- **Open-Source Hybrid AI Matching (`/recommendations`):** Ranks founders using local `Xenova/all-MiniLM-L6-v2` embeddings via `@huggingface/transformers` (cached in memory, with deterministic **TF-IDF** fallback) blended across tunable weights (**50%** semantic, **25%** skill overlap, **15%** industry/interest, **10%** location/career fit) without artificial score inflation.
- **Grounded Email Studio & Dispatch Safety (`/email-studio`):** Generates **Professional**, **Friendly**, or **Direct** outreach grounded exclusively in verified facts (shared skills, industry focus, shared prior company, or shared university) displayed in **Transparent Personalization Facts**, checks syntax and DNS MX records, and locks **Nodemailer** delivery strictly to `TEST_EMAIL_TO` (with Simulated Outbox fallback and HTTP `403` directory email blocks).
- **Outreach CRM & Live Analytics (`/outreach`, `/dashboard`):** Track founders across **7** explicit statuses (`Saved`, `Draft`, `Ready for Review`, `Test Sent`, `Follow-up Planned`, manual `Replied`, `Archived`), diff-logged timelines, follow-up dates, per-founder Email History, and **6** real-time active-record KPIs.

---

## Quick Start

```bash
npm install
npm run dev
```

Visit `http://localhost:3000` and click **Open Demo Workspace** to evaluate all workflows immediately, or follow [`docs/SETUP.md`](./docs/SETUP.md) to connect Supabase and safe SMTP test delivery.

---

## Verification & Quality Scripts

```bash
npm run typecheck         # TypeScript static verification
npm run lint              # ESLint checks
npm run test              # Vitest suite (15 test files)
npm run seed:check        # Dataset provenance & schema integrity check
npm run seed:attribution  # Source attribution coverage audit
npm run build             # Production Next.js App Router build
```

---

## Documentation Suite

| Document | Purpose |
| :--- | :--- |
| [`docs/METHODOLOGY.md`](./docs/METHODOLOGY.md) | 9-section product methodology, verified USD pricing per 1,000 founders (Discovery vs. Verification), and Google-Doc-ready narrative |
| [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) | App Router structure, dual repository adapter, live auth guards, and AI/email safety architecture |
| [`docs/DATABASE_SOURCING.md`](./docs/DATABASE_SOURCING.md) | Verification rules, null-for-unknown policy, separated demo dataset (`data/demo-seed.ts`), and SQL migrations (`001`–`003`) |
| [`docs/SETUP.md`](./docs/SETUP.md) | Environment configuration, Supabase migrations, CLI seed/import scripts, and `TEST_EMAIL_TO` safety rules |
| [`docs/DEMO_GUIDE.md`](./docs/DEMO_GUIDE.md) | Step-by-step product walkthrough across all pages and safety checks |

---

## Demo Mode & Key Limitations

- **Demo Persistence Scope:** Without Supabase credentials, auth uses the `foundrreach_demo_session` cookie while workspace edits persist via server in-memory / `.foundrreach-demo-store.json` (`lib/database/demo-store.ts`) and browser `localStorage` (`foundrreach_demo_workspace_v1`). Workspace changes remain device/instance-local unless connected to Supabase PostgreSQL.
- **Contact Coverage & Verification Boundaries:** FoundrReach refuses to guess private founder emails (**34/46** remain `Unavailable`). Built-in DNS MX validation checks domain mail-exchange records only; it does **not** perform SMTP mailbox handshakes or verify individual inbox deliverability.
- **Safety Lock on Outbound Email:** Real SMTP dispatch is restricted exclusively to `TEST_EMAIL_TO` so real startup founders can never be emailed accidentally from MVP testing.
- **Manual Reply & Open Tracking:** Outreach statuses such as `Replied (Manual)` are user-updated; automated IMAP/webhook inbox polling and email open pixels are intentionally excluded from this MVP.
