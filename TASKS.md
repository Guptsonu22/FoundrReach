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
- [x] Implement grounded cold-email generator with fact citations and sparse-data fallback warnings
- [x] Implement email editor, preview, draft CRUD, `TEST_EMAIL_TO` safety guard, and Simulated/SMTP Outbox

### Phase 7: Outreach Tracking, Dashboard Analytics & Settings
- [x] Implement outreach CRUD, follow-up dates, notes, and activity timelines (`/outreach`)
- [x] Implement Recharts analytics dashboard (`/dashboard`) and matching weight controls (`/settings`)

### Phase 8: Documentation
- [x] Write `docs/METHODOLOGY.md`, `docs/DATABASE_SOURCING.md`, `docs/ARCHITECTURE.md`, `docs/SETUP.md`, `docs/DEMO_GUIDE.md`, and `README.md`

### Phase 9: QA, Testing & Deployment
- [x] Write and pass Vitest suite (`47/47` tests across 12 files), `typecheck`, `lint`, `seed:check`, and `next build`
- [x] Deploy live Demo Mode build to Vercel (`https://foundrreach.vercel.app`)
- [ ] Optional user action: configure Supabase + `TEST_EMAIL_TO` + SMTP env vars for persistent cloud DB and real test emails
