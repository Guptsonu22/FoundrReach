# FoundrReach Setup & Deployment Guide

## Prerequisites

- **Node.js:** v20+ (tested on Node v24.21.0)
- **npm:** v10+
- Optional for live cloud DB / test email delivery:
  - A free [Supabase](https://supabase.com) project
  - An SMTP credential (e.g., Gmail App Password, Mailtrap, or Postmark)
  - A [Vercel](https://vercel.com) account for hosting

---

## 1. Local Development (Zero-Config Demo Mode)

FoundrReach runs end-to-end **without any API keys or database setup**:

```bash
git clone <your-repo-url>
cd FoundrReach
npm install
npm run dev
```

Open `http://localhost:3000`, click **Open Demo Workspace** (or **Continue in Demo Mode** on `/login`), and explore the entire flow immediately.

### Useful Local Commands

```bash
npm run typecheck     # Run strict TypeScript checks
npm run lint          # Run ESLint across the repository
npm run test          # Run Vitest unit, safety, validation, and API tests
npm run seed:check    # Verify startup/founder seed data integrity
npm run build         # Build production bundle
```

---

## 2. Optional: Connect Supabase (PostgreSQL + Auth)

1. Create a new project in [Supabase](https://supabase.com).
2. Open **SQL Editor** and execute both migration files in order:
   - [`supabase/migrations/001_initial_schema.sql`](../supabase/migrations/001_initial_schema.sql)
   - [`supabase/migrations/002_phase2_schema_alignment.sql`](../supabase/migrations/002_phase2_schema_alignment.sql)
3. Copy `.env.example` to `.env.local` and configure:

```env
NEXT_PUBLIC_APP_MODE=auto
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

4. Populate the `startups` and `founders` tables using the seed script:

```bash
node --experimental-strip-types scripts/seed-supabase.ts
```

> **Security Note:** Never commit `.env` or `.env.local`, and never prefix `SUPABASE_SERVICE_ROLE_KEY` with `NEXT_PUBLIC_`.

---

## 3. Optional: Enable Safe Real Test Emails (SMTP)

By default, test emails are logged safely to the **Simulated Demo Outbox** without sending over the network.

To send real test emails **only to your own email address**:

```env
TEST_EMAIL_TO=your.personal.email@example.com
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your.personal.email@example.com
SMTP_PASS=your-app-password
SMTP_FROM=FoundrReach Test <your.personal.email@example.com>
```

Any attempt to test-send to an address other than `TEST_EMAIL_TO` (or any startup/founder address) is rejected by the server with HTTP `403 Forbidden`.

---

## 4. Deploy to Vercel

1. Push your code to a GitHub repository (ensure `.env*` files are excluded by `.gitignore`).
2. Import the repository in [Vercel](https://vercel.com/new).
3. Configure Environment Variables in Vercel Project Settings:
   - For zero-key Demo Deployment: set `NEXT_PUBLIC_APP_MODE=demo` and `FOUNDRREACH_ENABLE_LOCAL_EMBEDDINGS=false` (recommended on serverless hobby functions if cold-start model download exceeds 10s; TF-IDF fallback runs in <5ms, or leave `true` if using longer function timeouts).
   - For full Supabase + Test SMTP Deployment: set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `TEST_EMAIL_TO`, and `SMTP_*`.
4. Deploy! Vercel automatically builds Next.js with `npm run build`.
