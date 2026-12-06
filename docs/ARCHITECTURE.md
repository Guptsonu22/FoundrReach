# FoundrReach System Architecture

## High-Level Architecture

FoundrReach uses a modular Next.js App Router monolith with clear separation between UI presentation (`app/`, `components/`, `features/`), client synchronization (`hooks/`), domain engines (`lib/ai/`, `lib/scoring/`, `lib/parsing/`, `lib/email/`), Zod validation (`lib/validation/`), and dual-mode persistence (`lib/database/`).

```mermaid
flowchart TB
  UI["Next.js App Router UI (Pages & Components)"]
  Provider["FoundrReachProvider (Client State + Demo localStorage Sync)"]
  API["Next.js Route Handlers (app/api/* + Zod Validation)"]

  subgraph Engines["Domain Engines (Zero Paid LLM APIs)"]
    Parser["Resume Parser (unpdf + mammoth + Rules)"]
    Embed["Transformers.js (Xenova/all-MiniLM-L6-v2)"]
    TFIDF["TF-IDF Cosine Fallback"]
    Matcher["Weighted Compatibility Scorer & Explainer"]
    Generator["Grounded Email Generator"]
    Verifier["Syntax + DNS MX Verifier"]
    Sender["Safe Test-Send Gate (TEST_EMAIL_TO + Nodemailer)"]
  end

  subgraph Persistence["Dual Persistence Layer"]
    Repo["Unified Repository (lib/database/repository.ts)"]
    Supa["Supabase PostgreSQL + Auth + RLS"]
    Demo["Demo Store (.foundrreach-demo-store.json / Memory)"]
  end

  UI --> Provider
  Provider --> API
  API --> Parser
  API --> Matcher
  Matcher --> Embed
  Matcher --> TFIDF
  API --> Generator
  API --> Verifier
  API --> Sender
  API --> Repo
  Repo --> Supa
  Repo --> Demo
```

---

## Folder Structure

- `app/`: App Router pages (`/` landing, `(auth)/login`, `(auth)/signup`, `(app)/*` protected workspace routes) and API route handlers (`app/api/**`).
- `components/ui/`: Accessible Radix + Tailwind UI primitives (Button, Card, Badge, Dialog, Select, Tabs, Switch, Toast, TagInput, ConfirmDialog, Skeleton).
- `components/layout/`: Responsive sidebar & mobile navigation shell (`AppShell`).
- `features/`: Domain-scoped interactive feature modules (`auth`, `profile`, `founders`).
- `lib/ai/`: Transformers.js local embedding pipeline (`embeddings.ts`) and grounded email generator (`email-generator.ts`).
- `lib/scoring/`: TF-IDF vectorizer/normalizer (`tfidf.ts`) and multi-dimensional matching engine (`matcher.ts`).
- `lib/parsing/`: Resume validation and PDF/DOCX/TXT extraction (`resume-parser.ts`).
- `lib/email/`: Syntax + live DNS MX validation (`verifier.ts`) and safe test-send guard (`test-sender.ts`).
- `lib/database/`: Supabase SSR client (`supabase-client.ts`), Demo Store (`demo-store.ts`), and unified CRUD repository (`repository.ts`).
- `lib/validation/`: Zod schemas (`schemas.ts`).
- `lib/auth/`: Server-side session resolver (`session.ts`).
- `hooks/`: React state & localStorage persistence provider (`use-foundrreach.tsx`).
- `data/`: Verified Indian startup/founder dataset (`startups.ts`, `founders.ts`) and demo starter profile (`demo-profile.ts`).
- `supabase/migrations/`: SQL schema and Row Level Security policies (`001_initial_schema.sql`).
- `scripts/`: Seed validation and Supabase seeding utilities (`verify-seed.ts`, `seed-supabase.ts`).
- `tests/`: Automated Vitest unit, safety, validation, and API tests.

---

## Dual-Mode Persistence & Safety Guarantees

1. **Zero-Config Demo Mode:** When `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are unset (or `NEXT_PUBLIC_APP_MODE=demo`), FoundrReach runs cleanly without any credentials. User interactions persist in browser `localStorage` and local server demo state, clearly labeled as Demo Mode.
2. **Production Supabase Mode:** When Supabase keys are configured, `getServerAuthUser()` validates the user via Supabase Auth SSR cookies, and `repository.ts` queries PostgreSQL tables protected by Row Level Security (`auth.uid() = user_id`).
3. **Outbound Email Safety Gate:** `executeSafeTestSend()` enforces two non-negotiable server checks:
   - Rejects (`403 Forbidden`) any email address present in the researched startup/founder directory.
   - When `TEST_EMAIL_TO` is set, rejects (`403 Forbidden`) every address except `TEST_EMAIL_TO`.
   - When SMTP is unconfigured, logs into the Simulated Outbox only (never sending network mail).
