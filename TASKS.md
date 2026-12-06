# FoundrReach Implementation Tasks & Roadmap

**Project:** FoundrReach (`Discover founders. Build connections. Get opportunities.`)  
**Repository State:** Existing project (`origin/main` at commit `5ab3924`)  
**Last Updated:** 2026-12-06

---

## Verified Folder Structure

```text
FoundrReach/
├── app/
│   ├── (auth)/login/, signup/        # Login, Signup & Demo Access pages
│   ├── (app)/                        # Protected workspace routes
│   │   ├── dashboard/                # KPI metrics, Recharts charts, recent activity
│   │   ├── onboarding/               # Guided onboarding wizard & CV upload
│   │   ├── profile/                  # Candidate profile editing
│   │   ├── startups/                 # Indian startup discovery + custom add modal
│   │   ├── founders/                 # Founder directory + [id] detail view
│   │   ├── recommendations/          # Explainable AI match ranking
│   │   ├── email-studio/             # Grounded email composer, preview & safe test send
│   │   ├── outreach/                 # Outreach pipeline tracker & timeline
│   │   ├── data-sourcing/            # Data methodology & cost per 1,000 contacts
│   │   └── settings/                 # Matching weights, defaults & runtime diagnostics
│   ├── api/                          # Next.js App Router API handlers
│   ├── globals.css, layout.tsx, page.tsx, error.tsx, not-found.tsx
├── components/
│   ├── layout/app-shell.tsx          # Responsive sidebar & mobile navigation
│   └── ui/                           # Reusable Radix + Tailwind primitives
├── features/                         # Domain UI modules (auth, profile, founders)
├── lib/
│   ├── ai/                           # Transformers.js embeddings & grounded email generator
│   ├── auth/                         # Session & demo cookie resolver
│   ├── database/                     # Supabase SSR client, Demo store & unified repository
│   ├── email/                        # Syntax/DNS MX verifier & TEST_EMAIL_TO safe sender
│   ├── parsing/                      # PDF/DOCX/TXT resume parser & validator
│   ├── scoring/                      # TF-IDF cosine fallback & weighted matcher
│   └── validation/                   # Zod schemas
├── types/index.ts                    # Shared TypeScript interfaces
├── hooks/use-foundrreach.tsx         # Client provider & Demo localStorage persistence
├── data/                             # Researched Indian startups (28), founders (46), demo profile
├── docs/                             # METHODOLOGY.md, DATABASE_SOURCING.md, ARCHITECTURE.md, SETUP.md, DEMO_GUIDE.md
├── scripts/                          # verify-seed.ts & seed-supabase.ts
├── supabase/migrations/              # 001_initial_schema.sql (tables + RLS policies)
└── tests/                            # Vitest unit, safety, validation, API & UI component tests
```

---

## Required Environment Variables

FoundrReach runs in **Demo Mode** with **zero required environment variables**. Configure optional keys in `.env.local` (see `.env.example`) for live database persistence or real test emails:

| Variable | Scope | Required? | Purpose |
| :--- | :--- | :--- | :--- |
| `NEXT_PUBLIC_APP_MODE` | Public | Optional | `"auto"` (uses Supabase if configured, else Demo Mode) or `"demo"` |
| `NEXT_PUBLIC_APP_URL` | Public | Optional | Base application URL (default `http://localhost:3000`) |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Optional | Supabase project URL for PostgreSQL + Auth |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Optional | Supabase anonymous public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only | Optional | Used only by `scripts/seed-supabase.ts` (never prefix with `NEXT_PUBLIC_`) |
| `TEST_EMAIL_TO` | Server-only | Required for real test send | Strict single-recipient allowlist for SMTP test emails |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Server-only | Optional | SMTP credentials; when omitted, test sends log to Simulated Outbox |
| `FOUNDRREACH_ENABLE_LOCAL_EMBEDDINGS` | Server-only | Optional | Enables local `Xenova/all-MiniLM-L6-v2` (default `true`; auto-disabled on Vercel unless `FOUNDRREACH_FORCE_SERVERLESS_EMBEDDINGS=true`) |
| `FOUNDRREACH_EMBEDDING_MODEL`, `FOUNDRREACH_EMBEDDING_TIMEOUT_MS` | Server-only | Optional | Embedding model ID & timeout guard (`8000` ms) |
| `EMAIL_VERIFIER_PROVIDER`, `EMAIL_VERIFIER_API_KEY` | Server-only | Optional | Opt-in external verifier hook (`none` by default) |

---

## Phased Implementation Roadmap

### Phase 0: Workspace Inspection & Planning
- [x] Inspect Node.js (`v24.21.0`), npm (`11.19.0`), git status, installed packages, and existing project tree
- [x] Confirm existing codebase status and preserve all valuable existing files
- [x] Document folder architecture, roadmap, and environment variables in `TASKS.md`
- [x] Audit module completion in `IMPLEMENTATION_STATUS.md`

### Phase 1: Project Initialization & Design System
- [x] Configure Next.js 16 App Router, TypeScript strict mode, Tailwind CSS, PostCSS, and ESLint
- [x] Define light B2B SaaS color tokens, typography (`Plus Jakarta Sans`, `Instrument Serif`, `JetBrains Mono`), and focus-visible rules in `app/globals.css` & `app/layout.tsx`
- [x] Build core UI primitives (`button`, `card`, `badge`, `input`, `textarea`, `label`, `select`, `dialog`, `confirm-dialog`, `dropdown-menu`, `tooltip`, `empty-state`, `tabs`, `switch`, `skeleton`, `tag-input`, `toast`), custom `BrandLogo`, and responsive `AppShell` with sidebar + top navigation bar
- [x] Complete remaining installed Radix UI wrapper components (`tooltip.tsx`, `dropdown-menu.tsx`) for consistent component library coverage

### Phase 2: Database Architecture & Researched Startup Dataset
- [x] Author PostgreSQL migrations, foreign keys, indexes, validation constraints, triggers & RLS policies for all 8 core tables (`profiles`, `startups`, `founders`, `matches`, `saved_founders`, `email_drafts`, `outreach_events`, `user_settings`) in `supabase/migrations/001_initial_schema.sql` & `002_phase2_schema_alignment.sql`
- [x] Build unified repository (`lib/database/repository.ts`) + zero-credentials Demo Mode fallback (`lib/database/demo-store.ts`)
- [x] Curate and provenance-check 28 Indian startups & 46 founders (`data/startups.ts`, `data/founders.ts`) storing unknown fields strictly as `null`
- [x] Create clearly labeled separate demo dataset (`data/demo-seed.ts`), source attribution export, and database import scripts (`scripts/verify-seed.ts`, `scripts/seed-supabase.ts`, `scripts/import-dataset.ts`)

### Phase 3: Authentication, Onboarding, Resume Parsing & Profile
- [x] Implement login, signup, logout, demo access, protected `(app)` layout guard, and live-mode `401` API guards (`lib/auth/session.ts`)
- [x] Implement PDF/DOCX/TXT resume upload with strict extension/size/magic-byte validation & uncertain-field flags (`lib/parsing/resume-parser.ts`, `features/profile/resume-uploader.tsx`)
- [x] Build pre-save editable confirmation screen (`features/profile/resume-confirmation-panel.tsx`), profile completion indicator (`lib/validation/profile-completion.ts`, `features/profile/profile-completion-card.tsx`), 3-step onboarding wizard (`app/(app)/onboarding/page.tsx`), and manual profile/experience/role/city editor (`features/profile/profile-editor.tsx`)

### Phase 4: Startup & Founder Discovery
- [x] Build startup discovery directory (`app/(app)/startups/page.tsx`) with search, industry, location, stage, technology filters, empty/error states, sourced custom-startup CRUD (`POST`, `PATCH`, `DELETE /api/startups`), and dedicated startup detail pages (`app/(app)/startups/[id]/page.tsx`)
- [x] Build founder directory cards (`features/founders/founder-card.tsx`), detail profiles (`app/(app)/founders/[id]/page.tsx`), verified official bio/public profile links, data provenance badges, save/bookmark actions, and non-fabricated bio handling

### Phase 5: AI Matching Engine & Recommendations
- [x] Implement Transformers.js `Xenova/all-MiniLM-L6-v2` batch inference with LRU/model-scoped vector caching (`lib/ai/embeddings.ts`) and automatic deterministic TF-IDF cosine fallback (`lib/scoring/tfidf.ts`)
- [x] Implement uninflated cosine similarity + configurable weighted compatibility scoring (50/25/15/10 default), compatibility categories (`lib/scoring/categories.ts`), shared interests, startup context, and evidence-backed explanations (`/recommendations`, `/settings`)

### Phase 6: Personalized Email Generation, Review & Safe Test Send
- [x] Implement grounded cold-email generator (`lib/ai/email-generator.ts`) covering all 7 structural sections, 3 tones (`Professional`, `Friendly`, `Direct`), shared school/company/skill/interest overlaps without fabricated claims, and transparent personalization-facts panel (`/email-studio`)
- [x] Implement email syntax + DNS MX validation (`lib/email/verifier.ts`) with explicit non-mailbox-proof disclaimer, Nodemailer optional SMTP integration, hard server-side `TEST_EMAIL_TO` / real-founder block (`403`), and Simulated Outbox fallback (`lib/email/test-sender.ts`)

### Phase 7: Outreach Tracking, Dashboard Analytics & Settings
- [x] Implement full outreach CRUD (`POST`, `GET`, `DELETE /api/outreach`), all 7 statuses (`Saved`, `Draft`, `Ready for review`, `Test sent`, `Follow-up planned`, manual `Replied`, `Archived`), diff-aware activity timelines, notes, follow-up dates, filters, and per-founder Email History (`/outreach`)
- [x] Implement Recharts analytics dashboard (`/dashboard`) showing live counts for Total Startups, Total Founders, Recommended Founders, Saved Founders, Draft Emails, Test Sends, Match Distribution, Pipeline Stage Distribution, Recent Activity, and matching weight controls (`/settings`)

### Phase 8: Documentation
- [x] Write `docs/METHODOLOGY.md` with exact Proofr headings (`1. Approach` through `9. Beyond the product (brownie points)`), Google-Doc-ready formatting, Demo Mode & limitation disclosures, and verified 6 Dec 2026 USD pricing per 1,000 founders separating Discovery (Hunter.io, Apollo.io) vs. Verification (NeverBounce, ZeroBounce, Hunter Verifier)
- [x] Sync `app/(app)/data-sourcing/page.tsx` metrics & pricing table and update `README.md`, `docs/DATABASE_SOURCING.md`, `docs/ARCHITECTURE.md`, `docs/SETUP.md`, and `docs/DEMO_GUIDE.md` against all Phases 1–7 code and migrations (`001`–`003`)

### Phase 9: QA, Testing & Deployment
- [x] Run full Phase 9 QA audit: static dead-link & button-handler checks, `AppShell` mobile drawer / `AuthForm` / `404` / `Error` UI tests (`tests/phase9-qa-audit.test.ts`, `tests/phase9-qa-ui.test.tsx`), `typecheck`, `lint`, `test`, `seed:check`, and `next build`
- [x] Prepare `.env.example`, Supabase migration instructions (`001`–`003`), seed data instructions, Vercel config/deployment, GitHub README, Demo login instructions, and `FINAL_SUBMISSION_CHECKLIST.md`
- [ ] Optional human setup: configure Supabase keys + run `001`–`003` migrations/`seed-supabase.ts` and `TEST_EMAIL_TO` + `SMTP_*` env vars for persistent cloud DB and real SMTP test sending
