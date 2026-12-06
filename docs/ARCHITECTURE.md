# System Architecture (`FoundrReach`)

FoundrReach is built on **Next.js App Router** (`next ^16.5.0`), **React** (`^19.3.1`), **TypeScript** (`^5.9.3`), and **Tailwind CSS**, with a dual-mode persistence layer supporting **Supabase PostgreSQL + Auth** in live deployments and a **zero-credential Demo Mode** out of the box.

---

## 1. High-Level Request & Data Flow

```mermaid
flowchart TD
    UI["Next.js App Router UI (Client & Server Components)"] --> API["Next.js Route Handlers (/api/*)"]
    API --> AUTH["Session & Auth Guard (lib/auth/session.ts)"]
    AUTH --> REPO["Unified Data Repository (lib/database/repository.ts)"]
    REPO -->|"Live Mode (Supabase Configured)"| SB["Supabase PostgreSQL + RLS (lib/database/supabase-client.ts)"]
    REPO -->|"Demo Mode (In-Memory / JSON + localStorage)"| DEMO["Demo Workspace Store (lib/database/demo-store.ts)"]

    API --> PARSE["Resume Parser: unpdf / mammoth / 66-Skill Catalog (lib/parsing/resume-parser.ts)"]
    API --> MATCH["Hybrid Matcher: all-MiniLM-L6-v2 + TF-IDF Fallback (lib/scoring/matcher.ts)"]
    API --> EMAIL["Grounded Email Generator + Safety Boundary (lib/ai/email-generator.ts, lib/email/test-sender.ts)"]
    EMAIL -->|"TEST_EMAIL_TO + SMTP Configured"| SMTP["Nodemailer SMTP (Self-Addressed Test Only)"]
    EMAIL -->|"Simulated Outbox (Default)"| OUTBOX["Stored Test Outbox Event"]
```

---

## 2. Directory & Module Map

```text
FoundrReach/
├── app/
│   ├── page.tsx                         # Public landing page
│   ├── layout.tsx, globals.css          # Root layout, typography, Tailwind theme
│   ├── error.tsx, not-found.tsx         # Global error and 404 boundaries
│   ├── (auth)/                          # /login and /signup routes
│   ├── (app)/                           # Authenticated / Demo workspace shell
│   │   ├── dashboard/page.tsx           # Active-record KPIs, charts & recent activity
│   │   ├── onboarding/page.tsx          # Guided resume parsing & profile confirmation
│   │   ├── profile/page.tsx             # Candidate profile editor & completion card
│   │   ├── startups/page.tsx            # Startup directory, 5-facet filters & custom add
│   │   ├── startups/[id]/page.tsx       # Startup provenance, founders & custom Edit/Delete
│   │   ├── founders/page.tsx            # Founder directory, bookmarks & search
│   │   ├── founders/[id]/page.tsx       # Verified founder profile, email discovery & actions
│   │   ├── recommendations/page.tsx     # AI hybrid match ranking & inline weight sliders
│   │   ├── email-studio/page.tsx        # Grounded outreach drafting, MX check & safe test-send
│   │   ├── outreach/page.tsx            # CRM tracker, timelines, email history & notes
│   │   ├── data-sourcing/page.tsx       # Transparency dashboard, citations & cost math
│   │   └── settings/page.tsx            # Mode status, TEST_EMAIL_TO config & preferences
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
│   ├── layout/{app-shell,brand-logo}.tsx
│   └── ui/                              # Reusable primitives (dialog, confirm-dialog, dropdown-menu, empty-state, toast, tooltip, skeleton, etc.)
├── features/
│   ├── auth/{auth-form,demo-launch-button}.tsx
│   ├── founders/{email-research-panel,founder-card}.tsx
│   └── profile/{profile-completion-card,profile-editor,resume-confirmation-panel,resume-uploader}.tsx
├── lib/
│   ├── ai/
│   │   ├── embeddings.ts                # Transformers.js (all-MiniLM-L6-v2) + batch LRU cache
│   │   └── email-generator.ts           # Deterministic grounded outreach drafting + shared fact checks
│   ├── auth/session.ts                  # getServerAuthUser(), requireAuthInLiveMode(), demo cookie handling
│   ├── database/
│   │   ├── repository.ts                # Live Supabase <-> Demo Store adapter
│   │   ├── supabase-client.ts           # SSR & Admin Supabase clients + env detection
│   │   └── demo-store.ts                # Cookie-persisted Demo Mode state + static seed fallback
│   ├── email/
│   │   ├── verifier.ts                  # Syntax check, DNS MX lookup & pattern transparency
│   │   └── test-sender.ts               # Dynamic directory 403 block, TEST_EMAIL_TO allowlist & Nodemailer/Outbox
│   ├── parsing/resume-parser.ts         # PDF (unpdf), DOCX (mammoth), TXT & KNOWN_SKILLS_CATALOG
│   ├── scoring/
│   │   ├── matcher.ts                   # Hybrid weighted scoring & evidence explanations
│   │   ├── tfidf.ts                     # Deterministic lexical cosine fallback
│   │   └── categories.ts                # Compatibility threshold labels (Strong Match .. Low Compatibility)
│   └── validation/
│       ├── schemas.ts                   # Zod input validation schemas
│       └── profile-completion.ts        # computeProfileCompletion() checklist & % calculator
├── data/
│   ├── startups.ts                      # 28 verified Indian startups
│   ├── founders.ts                      # 46 verified founder records
│   ├── demo-profile.ts                  # Default demo applicant profile
│   └── demo-seed.ts                     # Isolated 2 synthetic demo startups & founders
├── hooks/
│   └── use-foundrreach.tsx              # Client workspace context & localStorage Demo cache (foundrreach_demo_workspace_v1)
├── supabase/migrations/
│   ├── 001_initial_schema.sql           # 8 relational tables, FKs, indexes & base RLS
│   ├── 002_phase2_schema_alignment.sql  # Phase 2 provenance columns & schema alignment
│   └── 003_phase4_custom_startup_delete_rls.sql # Custom startup ownership & DELETE RLS
├── scripts/                             # verify-seed.ts, import-dataset.ts, seed-supabase.ts
└── tests/                               # 15 Vitest unit, API route & UI component suites (+ setup.ts)
```

---

## 3. Dual Persistence & Live Auth Boundaries

- **Session Resolution (`lib/auth/session.ts`):** When `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are configured (and `NEXT_PUBLIC_APP_MODE` is not `"demo"`), `getServerAuthUser()` authenticates via Supabase SSR cookies (`supabase.auth.getUser()`). Otherwise, signed-in Demo users resolve from the `foundrreach_demo_session` cookie.
- **Live-Mode Route Protection:** API handlers call `requireAuthInLiveMode()` so unauthenticated callers receive HTTP `401` in live Supabase deployments, backed by PostgreSQL Row-Level Security policies across user-owned tables (`profiles`, `matches`, `saved_founders`, `email_drafts`, `outreach_events`, `user_settings`, and user-added `startups`).
- **Repository Abstraction (`lib/database/repository.ts`):** All UI pages and API routes read and write through the unified repository layer rather than querying Supabase or cookies directly, keeping both modes behaviorally consistent.

---

## 4. AI Matching & Personalization Pipeline

1. **Candidate Extraction & Confirmation:** `POST /api/resume/parse` extracts text via `unpdf` (PDF), `mammoth` (DOCX), or UTF-8 decoding (TXT), matches technical terms against the 66-skill `KNOWN_SKILLS_CATALOG`, parses education/experience/projects/prior companies, and renders [`ResumeConfirmationPanel`](../features/profile/resume-confirmation-panel.tsx) so users verify extracted data before persisting via `PUT /api/profile`.
2. **Hybrid Similarity Engine (`lib/scoring/matcher.ts`):** Computes raw (uninflated) cosine similarity using cached `Xenova/all-MiniLM-L6-v2` embeddings when local inference is enabled, falling back automatically to deterministic TF-IDF (`lib/scoring/tfidf.ts`) if model loading fails or times out. Default weights (`50%` semantic, `25%` skill overlap, `15%` industry/interest, `10%` location/preference) are user-adjustable.
3. **Grounded Email Studio & Dispatch Safety (`lib/email/test-sender.ts`):** Drafts reference only verified facts (shared prior company, shared institution, verified skills, and source-cited company traits). At send time (`POST /api/email/send-test`), `executeSafeTestSend()` rejects any seeded or user-added directory/founder email with `403`, enforces exact match against `TEST_EMAIL_TO` (or own profile email in Simulated Outbox when `TEST_EMAIL_TO` is unset), and marks real dispatches as `[FoundrReach Test Send]`.
