# Setup & Configuration Guide (`FoundrReach`)

FoundrReach runs in two modes:
1. **Demo Mode (Zero-Credential Default):** Works immediately after `npm install` with no external database or API keys required.
2. **Supabase Live Mode:** Uses Supabase PostgreSQL + Auth with Row-Level Security (RLS) when `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are configured and `NEXT_PUBLIC_APP_MODE` is not set to `"demo"`.

---

## 1. Local Quick Start (Demo Mode)

### Prerequisites
- **Node.js 22+** (supports `--experimental-strip-types` used by `npm run seed:check` and CLI seed scripts) and **npm**.

### Installation & First Run

```bash
npm install
npm run dev
```

Open `http://localhost:3000`, click **Open Demo Workspace** (or **Launch Demo**), and explore the full onboarding, matching, email drafting, and outreach workflows.

### Demo Login Instructions
- **Instant Demo Login:** On `/`, click **Open Demo Workspace** (or **Launch Demo** in the header), or navigate to `/login` or `/signup` and click **Continue in Demo Mode**. This sets the `foundrreach_demo_session` cookie for `Aarav Sharma (Sample Demo Profile)` (`demo-applicant@foundrreach.local`) with full access to onboarding, discovery, matching, Email Studio, and outreach tracking.
- **Email/Password Demo Login (No Supabase):** If Supabase env keys are unset, submitting any valid email + password (`>= 6` chars) on `/signup` or `/login` initializes a Demo session under that name/email.

---

## 2. Optional Environment Configuration (`.env.local`)

Copy [`.env.example`](../.env.example) to `.env.local` when enabling Supabase Live Mode, customizing local AI embeddings, or testing safe SMTP delivery:

```env
# App Mode: "auto" (uses Supabase if configured, otherwise Demo Mode) or "demo"
NEXT_PUBLIC_APP_MODE=auto
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Optional: Supabase (PostgreSQL + Auth)
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
# Server-only service role key (never expose with NEXT_PUBLIC_)
SUPABASE_SERVICE_ROLE_KEY=

# Safe Test-Send Configuration (Server-only)
TEST_EMAIL_TO=
SMTP_HOST=
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASS=
SMTP_FROM=

# Local AI Embeddings (Transformers.js)
FOUNDRREACH_ENABLE_LOCAL_EMBEDDINGS=true
FOUNDRREACH_EMBEDDING_MODEL=Xenova/all-MiniLM-L6-v2
FOUNDRREACH_EMBEDDING_TIMEOUT_MS=8000

# Optional: External Email Verifier (disabled by default)
EMAIL_VERIFIER_PROVIDER=none
EMAIL_VERIFIER_API_KEY=
```

### Safe Email Testing Rules (`TEST_EMAIL_TO` & Simulated Outbox)
- **Directory Hard Block:** `executeSafeTestSend()` (`lib/email/test-sender.ts`) rejects any email address belonging to a startup or founder in the seeded or user-added directory with HTTP `403`.
- **Real SMTP Dispatch:** Actual email delivery via **Nodemailer** happens **only** when `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, and `TEST_EMAIL_TO` are all set, `simulateOnly` is not forced, and the recipient matches `TEST_EMAIL_TO` verbatim. Real sends prepend `[FoundrReach Test Send]` to the subject line.
- **Simulated Outbox:** Leaving `SMTP_*` blank keeps FoundrReach in **Simulated Outbox** mode (stored locally/in-session for workflow preview without contacting external mail servers). When `TEST_EMAIL_TO` is configured, even simulated sends require exact match to `TEST_EMAIL_TO`; when `TEST_EMAIL_TO` is blank, simulated previews are restricted strictly to your own profile email.

### Local Embedding Configuration
- By default (`FOUNDRREACH_ENABLE_LOCAL_EMBEDDINGS=true`), FoundrReach loads `Xenova/all-MiniLM-L6-v2` via `@huggingface/transformers` (`FOUNDRREACH_EMBEDDING_TIMEOUT_MS=8000` default timeout).
- If model weights cannot be fetched or loaded offline, or if `FOUNDRREACH_ENABLE_LOCAL_EMBEDDINGS=false`, the matching engine automatically falls back to deterministic **TF-IDF cosine similarity** (`lib/scoring/tfidf.ts`).

---

## 3. Supabase PostgreSQL Setup (Live Mode)

1. Create a new project in [Supabase](https://supabase.com/).
2. Open **SQL Editor** and execute all three migrations **in order**:
   1. [`supabase/migrations/001_initial_schema.sql`](../supabase/migrations/001_initial_schema.sql) — Core relational schema (`profiles`, `startups`, `founders`, `matches`, `saved_founders`, `email_drafts`, `outreach_events`, `user_settings`), FKs, indexes, constraints, and base RLS policies.
   2. [`supabase/migrations/002_phase2_schema_alignment.sql`](../supabase/migrations/002_phase2_schema_alignment.sql) — Aligns verified provenance columns and Phase 2 schema constraints.
   3. [`supabase/migrations/003_phase4_custom_startup_delete_rls.sql`](../supabase/migrations/003_phase4_custom_startup_delete_rls.sql) — Adds user ownership and `DELETE` RLS policy support for custom user-added startups.
3. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and server-only `SUPABASE_SERVICE_ROLE_KEY` to `.env.local`.
4. Seed the researched Indian startup and founder dataset into PostgreSQL:

```bash
# Seed curated 28 startups and 46 founders
node --experimental-strip-types scripts/seed-supabase.ts

# Optional: include the 2 clearly labeled synthetic demo startups/founders
node --experimental-strip-types scripts/seed-supabase.ts --include-demo

# Optional: validate and import a custom JSON dataset file
node --experimental-strip-types scripts/import-dataset.ts <path-to-dataset.json>
```

---

## 4. Verification & Production Smoke Test

Run the built-in quality gates before deploying or sharing a build:

```bash
npm run typecheck
npm run lint
npm run test
npm run seed:check
npm run seed:attribution
npm run build
```

To verify the compiled production server locally:

```bash
npm run build
npx next start
```

---

## 5. Vercel Deployment

1. Configuration is included in [`vercel.json`](../vercel.json) (`framework: "nextjs"`, `maxDuration: 30` on `/api/match` and `/api/resume/parse`) and [`next.config.ts`](../next.config.ts) (`outputFileTracingExcludes` strips `onnxruntime-node` and `sharp` from serverless bundles so deployments fit Vercel Hobby limits and automatically use deterministic TF-IDF fallback).
2. Deploy via CLI:

```bash
vercel login
vercel link
vercel deploy --prod
```

3. For Demo Mode hosting, zero environment variables are required. To enable persistent cloud database + Auth or real test emails on Vercel, configure `.env.example` variables in **Vercel -> Settings -> Environment Variables**, run all three Supabase SQL migrations + `seed-supabase.ts`, and redeploy.
