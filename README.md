# FoundrReach

**Discover founders. Build connections. Get opportunities.**

FoundrReach is an open-source, grounded cold-emailing and founder-matching workspace tailored for discovering **Indian startups and their founders**. Built with Next.js App Router, TypeScript, Tailwind CSS, Hugging Face Transformers.js (`all-MiniLM-L6-v2` with deterministic TF-IDF fallback), and optional Supabase PostgreSQL + Auth.

---

## Key Capabilities

- **Zero-Key Demo Mode + Optional Supabase Live Mode:** Runs completely end-to-end out of the box without paid API keys or database provisioning, while supporting full Supabase PostgreSQL + Auth via environment variables.
- **Resume Parsing with Manual Review:** Extracts background facts from `.pdf` (`unpdf`), `.docx` (`mammoth`), and `.txt` resumes locally, flags uncertain extractions explicitly, and lets users verify before saving.
- **Researched Indian Startup & Founder Database:** Includes **28 Indian startups** and **46 founders** across AI, Developer Tools, FinTech, SaaS, SpaceTech, CleanTech/EV, HealthTech, and Robotics with stored source URLs, confidence scores, and strict anti-fabrication contact status labels.
- **Explainable AI Matching Engine:** Ranks founders using configurable weights (`50%` semantic similarity, `25%` skill overlap, `15%` industry/interest overlap, `10%` location/career fit) powered by local `Xenova/all-MiniLM-L6-v2` embeddings with automatic TF-IDF cosine fallback.
- **Grounded Cold-Email Studio:** Generates concise 80 to 150 word cold emails in `Professional`, `Friendly`, and `Direct` tones strictly from verified profile and startup facts, displaying every cited fact and generating transparent fallback warnings when data is sparse.
- **Email Verification & Strict Test-Send Safety:** Validates email syntax and checks live DNS MX records (`node:dns/promises`) without fabricating mailbox existence. Outbound test sending is locked exclusively to `TEST_EMAIL_TO` (or logged in Simulated Outbox mode when SMTP is unconfigured), and directory startup/founder addresses are strictly blocked.
- **Outreach Pipeline & Dashboard:** Full CRUD outreach tracking (`Saved`, `Draft`, `Ready for review`, `Test sent`, `Follow-up planned`, manual `Replied`, `Archived`) with notes, follow-up dates, timelines, and Recharts analytics.

---

## Quick Start

```bash
npm install
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) and click **Open Demo Workspace**.

For production Supabase setup, SMTP test-send configuration, and Vercel deployment instructions, see [`docs/SETUP.md`](./docs/SETUP.md).

---

## Documentation

- [`docs/METHODOLOGY.md`](./docs/METHODOLOGY.md) — Complete engineering, data sourcing, matching, email-finding, cost-per-1,000-founders, and product methodology
- [`docs/DATABASE_SOURCING.md`](./docs/DATABASE_SOURCING.md) — Full inventory of the 28 Indian startups and 46 founders with sources
- [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) — System architecture diagram, folder structure, and safety boundaries
- [`docs/SETUP.md`](./docs/SETUP.md) — Local setup, Supabase migrations, seeding, and Vercel deployment
- [`docs/DEMO_GUIDE.md`](./docs/DEMO_GUIDE.md) — 5-minute product walkthrough guide

---

## Verification & Testing

```bash
npm run typecheck   # TypeScript strict check
npm run lint        # ESLint
npm run test        # Vitest unit, safety, validation, and API tests
npm run seed:check  # Seed dataset provenance & schema checks
npm run build       # Production Next.js build
```
