# FoundrReach Methodology Document

**Project:** FoundrReach — Cold-Emailing & Startup Matching Workspace for Indian Startups  
**Assignment Context:** Proofr | Founding Full-Stack Tech. Internship Assignment  
**Last Updated:** 6 December 2026  

---

## 1. Approach

### How I Interpreted the Brief
The brief asked for an original cold-emailing product inspired by the user workflow of Mapped (`mpped.com`), adapted from investment banking networking to **Indian startups and their founders**, built frugally using open-source models and free tools, with zero API keys committed and zero emails sent to real founders during the assignment.

Rather than treating this as an AI text-generation demo, I framed the core problem around **three real failures in early-stage startup outreach**:

1. **Template spam destroys signal:** Candidates blast generic resumes to founders without explaining *why* their skills or interests overlap with what that startup actually builds.
2. **Hallucinated personalisation erodes trust immediately:** LLM wrappers that invent "shared passion for..." or fabricate alumni/company connections get caught in two seconds by technical founders.
3. **Unverified email guessing burns reputation:** Guessing `firstname@company.com` creates bounce spikes and violates honest sourcing when only public company inboxes or official team pages exist.

### What I Built & How It Evolved From Brief to Working Product
From the minimal brief, I built **FoundrReach** as a full-stack Next.js App Router + TypeScript application that works completely out of the box in **Demo Mode** (zero API keys required, persisting across browser storage and a local demo JSON store) while seamlessly upgrading to live **Supabase PostgreSQL + Auth** when environment variables are provided:

1. **Onboarding, Auth & Fact Extraction (`/login`, `/signup`, `/onboarding`, `/profile`):**
   - Users can sign up, sign in, or enter one-click **Demo Mode**.
   - Resume upload validates extensions (`.pdf`, `.docx`, `.txt`), enforces a 5 MB cap, checks binary `%PDF` and `PK` headers, and extracts raw text strictly in memory via `unpdf` (PDF) and `mammoth` (DOCX).
   - A rule-based parser extracts identity, education, 66 catalogued skills/technologies, experience, and projects while flagging uncertain fields (`uncertain: true`) instead of inventing missing values.
   - Users review and edit extracted facts in an **explicit pre-save confirmation screen** (`ResumeConfirmationPanel`) before applying them, and track readiness via an 8-section **Profile Completion Card** (`0–100%`).

2. **Indian Startup & Founder Discovery (`/startups`, `/startups/[id]`, `/founders`, `/founders/[id]`):**
   - Compiles **28 researched Indian startups** and **46 founders** across 5 metro hubs (`Bengaluru`, `Delhi NCR`, `Mumbai`, `Chennai`, `Hyderabad`), plus custom startup CRUD (`POST`, `PATCH`, `DELETE /api/startups` with starter-record protection).
   - Supports search, industry, hub location, funding stage, technology stack filters, saved-only toggles, email-availability toggles, verification badges, public bio links, and source URLs. Missing founder bios or emails remain honestly marked unavailable.

3. **Transparent AI Matching Engine (`/recommendations`, `/settings`):**
   - Ranks all indexed founders using a configurable `50%` semantic similarity / `25%` skill overlap / `15%` industry & interest / `10%` location & career fit model powered by local `@huggingface/transformers` (`Xenova/all-MiniLM-L6-v2`) with vector caching and an automatic deterministic TF-IDF cosine fallback.
   - Displays match score percentage, compatibility category (`Strong Match`, `Good Fit`, `Moderate Fit`, `Low Compatibility`), matching skills, shared interests, startup context, and itemized scoring evidence.

4. **Grounded Email Studio & Safe Test Sending (`/email-studio`):**
   - Generates structured cold emails in `Professional`, `Friendly`, or `Direct` tones strictly from verified profile, startup, and founder overlaps, displaying every cited source fact in a **Transparent Personalization Facts** panel.
   - Server-enforced recipient safety blocks any email belonging to a startup or founder in the database (`HTTP 403`) and restricts live SMTP sending (`nodemailer`) exclusively to `TEST_EMAIL_TO`. When SMTP is unconfigured, test sends log to an explicitly labeled **Simulated (Demo Outbox)** table.

5. **Outreach Tracking & Active-Record Dashboard (`/outreach`, `/dashboard`):**
   - Tracks 7 explicit outreach statuses (`Saved`, `Draft`, `Ready for review`, `Test sent`, `Follow-up planned`, manual `Replied`, `Archived`) with notes, follow-up date pickers, per-founder Email History, and diff-logged Activity Timelines.
   - Dashboard KPIs (`Total Startups`, `Total Founders`, `Recommended Founders`, `Saved Founders`, `Draft Emails`, `Test Sends`), match distributions, sector charts, and recent activity compute directly from active-provider records with clear disclaimers that replies and delivery are never polled automatically.

---

## 2. Data sourcing

### How the Indian Startup Database Was Compiled
I manually compiled **28 Indian startups** and **46 founders** from publicly accessible, terms-compliant primary and institutional sources (last checked **6 December 2026**):

- **Official Company Websites, Team Bios & Contact/Careers Pages:** Direct verification of products, tech stacks, headquarters, careers pages, and public contact addresses (for example `sarvam.ai`, `composio.dev`, `appsmith.com`, `superkalam.com`, `smallest.ai`, `100ms.live`, `sprinto.com`, `atomicwork.com`, `atlan.com`, `hasura.io`, `postman.com`, `browserstack.com`, `razorpay.com`, `zerodha.com`, `groww.in`, `setu.co`, `smallcase.com`, `juspay.io`, `cashfree.com`, `pixxel.space`, `agnikul.in`, `skyroot.in`, `exponent.energy`, `atherenergy.com`, `qure.ai`, `orangewood.co`, `neysa.ai`, and `rocketium.ai`).
- **Public Accelerator & Investor Portfolios:** Y Combinator public company listings (`Composio` W24, `SuperKalam` W23, `Orangewood Labs` W18, `Cashfree` S17, `Razorpay` W15), Peak XV Partners, Lightspeed, Accel, Blume Ventures, and 3one4 Capital portfolio releases.
- **Editorial Interviews & Public Bio Disclosures:** Used strictly to verify factual education and prior organizations (for example IIT Bombay, IIT Madras, IIT Kharagpur, IIT Roorkee, IIT Guwahati, BITS Pilani, IIIT Hyderabad, ISRO, UIDAI/Aadhaar, Flipkart, Disney+ Hotstar, Netmagic).

### Why I Chose These 28 Startups ("Startups I Would Want to Work At")
I filtered for engineering-driven, high-craft Indian product companies spanning five technical ecosystems where a founding or full-stack engineer can own meaningful systems early:
1. **AI & Agent Infrastructure (6):** Sarvam AI, Composio, Smallest.ai, Atomicwork, Neysa, SuperKalam.
2. **Developer Tools & Cloud Infrastructure (5):** Appsmith, Hasura, Postman, 100ms, BrowserStack.
3. **B2B SaaS, Data & Compliance (3):** Atlan, Sprinto, Rocketium.
4. **FinTech Infrastructure & Consumer Finance (7):** Razorpay, Zerodha, Groww, Setu, Smallcase, Juspay, Cashfree Payments.
5. **DeepTech, SpaceTech, CleanTech/EV, HealthTech & Robotics (7):** Pixxel, Agnikul Cosmos, Skyroot Aerospace, Exponent Energy, Ather Energy, Qure.ai, Orangewood Labs.

### Strict Provenance & Anti-Fabrication Standards
- No bots bypassing login walls, paywalls, or `robots.txt` policies were used.
- Every startup and founder entry stores `sourceUrls`, `dataLastChecked` (`2026-12-06`), `dataConfidence` (`high` or `medium`), and `verificationStatus` (`Verified Public Source` or `Partially Verified`).
- **30 founders** retain verified official company/bio URLs (`Official Bio`) while **16** without dedicated bio pages store `null` (`Unavailable`).
- **12 founder records** expose verified company/hiring contacts found on official startup pages (for example `support@composio.dev`, `join@pixxel.space`, `humancapital@agnikul.in`, `support@zerodha.com`, `support@hasura.io`, `sales@appsmith.com`, `contact@exponent.energy`) and are explicitly labeled `Public Company Contact Only`. All **34 remaining personal emails** store `null` (`Unavailable`).
- Sample synthetic records for schema/test isolation live separately in `data/demo-seed.ts` (`isDemoData: true`, `"Demo Sample"`), never mixed into the 28 researched startups.

See `docs/DATABASE_SOURCING.md` for the full 28-company inventory table.

---

## 3. Email-finding method

### Practical Workflow: Free-First Discovery + Honest Verification
Guessing `first@startup.com` causes hard bounces that damage sender domain reputation. Instead, FoundrReach implements a three-stage workflow in `lib/email/verifier.ts` and `features/founders/email-research-panel.tsx`:

1. **Discovery from Public Channels (Tier 1, $0):**
   - Check the company's official `/contact`, `/careers`, `/about`, and press pages before attempting any third-party lookup.
   - Check public founder links (official engineering blogs, open-source git commit emails on GitHub, conference talks, YC profiles) only when publicly published by the founder.
   - Record every discovered contact in FoundrReach along with `discoveryMethod` (`Official Website`, `Careers Page`, `Public Press / Directory`, or `Manual Research`) and mandatory `sourceUrl`.

2. **Built-in Syntax & Live DNS MX Validation (Tier 2, $0):**
   - Whenever a user inspects or saves an email in `/founders/[id]`, `/api/email/verify` runs:
     - RFC-style syntax & length check (`<= 254` chars).
     - Disposable domain blocklist detection (flagging `mailinator.com`, `yopmail.com`, etc. as `Risky`).
     - Role-account classification (`support@`, `careers@`, `join@`, `sales@`, `humancapital@`, etc.) so users know whether they are messaging an organizational inbox rather than a personal founder inbox.
     - Live Node.js `dns.resolveMx(domain)` lookup (with a 4-second timeout) to check if the domain publishes valid MX mail exchangers (`MX Validated` vs `Risky`).
   - **Critical Honesty Rule:** Both `/founders/[id]` and `/email-studio` explicitly state: *"MX validation confirms the domain accepts mail; it does not prove an individual mailbox exists."* Even commercial SMTP handshake probes cannot give 100% certainty on catch-all Google Workspace / Microsoft 365 domains common at Indian startups.

3. **Optional Commercial API Verification Hook (Tier 3, Disabled by Default):**
   - `lib/email/verifier.ts` exposes an environment-guarded extension boundary (`EMAIL_VERIFIER_PROVIDER` + `EMAIL_VERIFIER_API_KEY`) so a production deployment can plug in SMTP verification APIs later without altering UI workflows.

### Cost to Find & Verify Emails for 1,000 Founders
All pricing below reflects publicly available vendor pricing checked on **6 December 2026** in **USD**, with **Discovery** and **Verification** calculated separately:

#### A. Discovery Cost Breakdown (Finding 1,000 Founder Emails)
| Discovery Approach | Plan & Unit Pricing (USD, Checked 6 Dec 2026) | Calculation for 1,000 Founders | Amortized Cost (1k) | Upfront Cash Needed | Source URL |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Manual / Public Research** | $0 (official startup sites, YC, VC directories) | $0 × 1,000 (~50–65 hrs manual QA) | **$0.00** | **$0.00** | Built into FoundrReach |
| **Hunter.io Starter** | **$49/mo** monthly (**$34/mo** annual = $408/yr) for **2,000 credits/mo**; **1 credit = 1 email found** (misses free) | 1,000 credits ÷ 2,000 × $49 (or × $34 annual) | **$24.50 USD** monthly (**$17.00** annual) | **$49.00 USD** (1 mo) | [hunter.io/pricing](https://hunter.io/pricing) |
| **Apollo.io Basic** | **$65/seat/mo** monthly (**$49/seat/mo** annual) for **2,500 credits/mo**; **1 credit = 1 verified email reveal** | 1,000 credits ÷ 2,500 × $65 (or × $49 annual) | **$26.00 USD** monthly (**$19.60** annual) | **$65.00 USD** monthly (**$49.00** annual) | [apollo.io/pricing](https://www.apollo.io/pricing) |

#### B. Verification Cost Breakdown (Checking 1,000 Emails)
| Verification Approach | Plan & Unit Pricing (USD, Checked 6 Dec 2026) | Calculation for 1,000 Checks | Amortized Cost (1k) | Upfront Cash Needed | Source URL |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **FoundrReach Syntax + DNS MX** | $0 (local Node `dns.resolveMx`) | Domain-level MX check only (no individual mailbox proof) | **$0.00** | **$0.00** | Built into `lib/email/verifier.ts` |
| **NeverBounce PAYG** | **$8.00 per 1,000 credits** ($0.008/check; minimum pack = 1,000 credits; 12-mo expiry) | 1 × $8.00 | **$8.00 USD** | **$8.00 USD** | [neverbounce.com/pricing](https://neverbounce.com/pricing) |
| **Hunter.io Email Verifier** | **0.5 credits per verification** out of unified Starter credits ($49/mo for 2,000 credits) | 1,000 × 0.5 = 500 credits ÷ 2,000 × $49 (API bulk Data Platform starts ~$11/1k) | **$12.25 USD** monthly (**$8.50** annual) | Covered inside Starter ($49/mo) | [hunter.io/pricing](https://hunter.io/pricing) |
| **ZeroBounce PAYG** | Minimum PAYG tier is **2,000 credits for $39.00** ($0.0195/credit; no 1,000-credit PAYG tier; credits never expire) | Must buy 2,000-credit minimum ($39.00); 1,000 credits remain unused | **$19.50 USD** amortized | **$39.00 USD** upfront (100/mo Free tier) | [zerobounce.net/email-validation-pricing](https://www.zerobounce.net/email-validation-pricing/) |

#### C. Combined Cost Summary per 1,000 Founders
- **Lean / Free-First Pipeline (Used in MVP):** **$0.00 USD discovery + $0.00 USD DNS MX verification = $0.00 USD** (requires ~50–65 hours of manual research across official sites, GitHub, and directories).
- **Best-Value Commercial Stack (Hunter Discovery + NeverBounce Verification):** **$24.50 USD discovery + $8.00 USD verification = $32.50 USD amortized** (**$57.00 USD** total single-month cash outlay), OR **$49.00 USD total** using a single Hunter Starter month (`1,000` discovery + `500` verification = `1,500 / 2,000` credits used) with ~4–8 hours QA time.
- **Apollo + ZeroBounce Stack:** **$19.60–$26.00 USD discovery + $19.50 USD verification amortized = $39.10–$45.50 USD amortized** (**$88.00–$104.00 USD** upfront for 1 month seat + 2,000-credit PAYG pack), or **$0.00 USD** for micro-batches within Apollo Free (`75` credits/mo) + ZeroBounce Free (`100` credits/mo).

---

## 4. Matching and personalisation

### How Candidates Are Matched and Ranked (`lib/scoring/matcher.ts`)
FoundrReach computes an auditable `0–100` compatibility score across four configurable dimensions (weights automatically normalized to sum to `1.0`):

1. **50% Semantic Similarity:**
   - Builds a candidate text profile (headline, university, skills, technologies, interests, preferred roles/locations, experience, projects, career goals) and compares it via **cosine similarity** against each founder+startup corpus (founder bio, education, prior companies, domain focus, startup industry, sub-sector, stage, location, description, hiring relevance, stack).
   - **Primary Engine (`lib/ai/embeddings.ts`):** Runs `Xenova/all-MiniLM-L6-v2` quantized (`dtype: "q8"`) feature extraction with mean pooling and L2 normalization via `@huggingface/transformers`. Batches inference (`16` documents/chunk), caches embeddings in a 500-entry model-scoped LRU map tracking hits/misses, and applies an 8-second timeout guard.
   - **Deterministic Fallback (`lib/scoring/tfidf.ts`):** If local embeddings are disabled (such as Vercel hobby functions where `onnxruntime-node` exceeds serverless size caps) or fail to load, matching switches automatically to IDF-weighted TF-IDF cosine similarity with normalized domain synonyms (`nextjs` -> `next.js`, `postgres` -> `postgresql`, `bangalore` -> `bengaluru`, `gurgaon`/`noida` -> `delhi ncr`).
   - **No Fabricated Similarity Boost:** Raw cosine similarity is clamped cleanly to `[0, 1]` and scaled strictly (`cos * 100`) without artificial multipliers or score floors. An empty profile yields `0%` similarity and `Low Compatibility`.

2. **25% Technical Skill Overlap:**
   - Matches candidate skills + technologies against startup technologies, founder domain focus, and company descriptions.
   - Short skill tokens (`< 4` characters, such as `"Go"` or `"C"`) require exact normalized token equality so `"Go"` never falsely substring-matches `"MongoDB"` or `"Django"`.

3. **15% Industry & Interest Match:**
   - Compares explicit candidate interests and filtered domain terms from career goals against startup industry, sub-sector, and founder focus tags (weighting `65%` explicit tags + `35%` goal term alignment when both exist).

4. **10% Location & Career Preference Compatibility:**
   - Evaluates city hub overlap (`45` pts; `25` pts for `Remote`), startup stage preference (`30` pts), target role alignment (`25` pts), and factual shared-institution detection (`educationSummary` containing user `university`).

### Compatibility Categories & Score Explanations
Each ranked result assigns a category (`Strong Match` >= `75`, `Good Fit` `50–74`, `Moderate Fit` `25–49`, `Low Compatibility` < `25`), lists exact **Matching Skills**, **Shared Interests**, and **Relevant Startup Context**, and generates an itemized `supportingEvidence` breakdown showing each factor's exact contribution alongside the active engine (`all-MiniLM-L6-v2` or `tfidf-cosine-fallback`). Users can tune weights both inline on `/recommendations` and in `/settings`.

### Keeping Every Cold Email True and Personal (`lib/ai/email-generator.ts`)
Instead of asking a generative LLM to hallucinate compelling hooks, FoundrReach composes 80–150 word drafts in `Professional`, `Friendly`, and `Direct` tones deterministically from verified overlaps:
- **Structure:** Subject line -> Personalized greeting (`Hi <FirstName>,`) -> Opener tailored to startup sector & tone -> **Verified Shared Connection** (shared university `sharedSchool`, shared prior company `sharedCompany`, overlapping skills, or aligned domain interest — never invented if absent) -> Factual introduction (real university, companies, project, or verified stack) -> Clear 15-minute call CTA -> Closing (`Best regards,` / `Warm regards,` / `Best,`) -> Signature.
- **Transparency:** Every fact referenced in the copy is recorded in `factsUsed` (tagged `User Profile`, `Founder Record`, or `Startup Record`) and displayed in the **Transparent Personalization Facts** panel next to the editor. If the user's profile lacks verified facts, the generator outputs an honest fallback draft containing an explicit `[Please add 1-2 sentences...]` placeholder and amber review warnings.

---

## 5. Tools and AI used

- **Open-Source Sentence Embeddings & Fallback NLP:**
  - `@huggingface/transformers` (`Xenova/all-MiniLM-L6-v2` quantized) for zero-cost local vector embeddings and batch cosine scoring.
  - Custom IDF-weighted TF-IDF vectorizer & synonym normalizer (`lib/scoring/tfidf.ts`) for fast deterministic fallback when running serverless or offline.
- **Deterministic Document Parsing (No External LLM APIs):**
  - `unpdf` (`extractText`) for PDF parsing, `mammoth` for DOCX parsing, plus a rule-based extractor (`KNOWN_SKILLS_CATALOG` of 66 skills, email/education/experience/project heuristics) with mandatory editable review (`ResumeConfirmationPanel`).
- **Verification & Optional SMTP Delivery:**
  - Node `node:dns/promises` (`resolveMx`) for domain MX validation and `nodemailer` for opt-in self-addressed test delivery.
- **Frontend & Testing Stack:**
  - Next.js 16 (App Router + Turbopack), React 19, TypeScript 5.9 (`strict`), Tailwind CSS, Radix UI (`dialog`, `dropdown-menu`, `label`, `select`, `switch`, `tabs`, `tooltip`), Lucide React, Recharts 3, Zod 4, and Vitest 4 + React Testing Library.
- **AI Coding Assistance Disclosure:**
  - Agentic coding tools were used to scaffold components, write automated test suites, and iterate cleanly across phases, with all generated code audited, typechecked, linted, built, and verified against live endpoints and unit tests.

---

## 6. Tech stack and architecture

- **Frontend:** Next.js 16.5 App Router (`app/`), React 19, TypeScript strict mode, Tailwind CSS, reusable shadcn/Radix UI primitives (`components/ui/*`), custom `BrandLogo`, and responsive sidebar/top-nav `AppShell` (`components/layout/app-shell.tsx`).
- **Backend & Validation:** Next.js Route Handlers (`app/api/**`) validated with Zod schemas (`lib/validation/schemas.ts`) and guarded by `requireAuthInLiveMode()` (`lib/auth/session.ts`) whenever Supabase Auth is enabled.
- **Unified Dual-Mode Persistence (`lib/database/repository.ts`):**
  - **Live Supabase Mode:** Uses `@supabase/ssr` + PostgreSQL migrations (`001_initial_schema.sql`, `002_phase2_schema_alignment.sql`, `003_phase4_custom_startup_delete_rls.sql`) across 8 normalized tables (`profiles`, `startups`, `founders`, `matches`, `saved_founders`, `email_drafts`, `outreach_events`, `user_settings`, plus `test_email_outbox` / `founder_email_research`) protected by Row Level Security (`auth.uid() = user_id` / creator ownership).
  - **Zero-Key Demo Mode:** Activates automatically when Supabase keys are absent (or `NEXT_PUBLIC_APP_MODE=demo`), storing changes in an in-memory/JSON server store (`.foundrreach-demo-store.json`) plus client browser `localStorage` (`hooks/use-foundrreach.tsx`).
- **Safety Boundary (`lib/email/test-sender.ts`):**
  - Rejects (`HTTP 403`) any recipient email matching a startup or founder in either starter seed data or user-added/researched directory records.
  - Enforces exact allowlist matching against `TEST_EMAIL_TO` when configured (and locks unconfigured demo previews to the user's demo profile email with no network SMTP calls).

See `docs/ARCHITECTURE.md` for architecture diagrams and directory layout.

---

## 7. Costs

### Assignment / Current MVP Operating Costs (Dec 2026, USD)
- **AI Models & Parsing:** **$0.00/mo** (local `Xenova/all-MiniLM-L6-v2` / TF-IDF + deterministic rules; zero paid OpenAI/Anthropic API keys).
- **Email Discovery & Verification:** **$0.00/mo** (manual sourcing + built-in syntax & DNS MX validation).
- **Outbound Email:** **$0.00/mo** (Simulated Demo Outbox, or user's own Gmail/SMTP app credentials to `TEST_EMAIL_TO`).
- **Hosting & Database (Free / Hobby Tiers Checked 6 Dec 2026):**
  - **Vercel Hobby:** **$0.00/mo** for personal/non-commercial assignment use (`100 GB` Fast Data Transfer, `1M` CDN requests) [`https://vercel.com/pricing`].
  - **Supabase Free:** **$0.00/mo** (`2` projects, `500 MB` DB, `1 GB` file storage, `50,000` MAUs, `5 GB` egress; note inactive free projects auto-pause after `7` days) [`https://supabase.com/pricing`].
- **Total Current MVP Monthly Cost:** **$0.00 USD/month**.

### Projected Cost at Production Scale (e.g., 1,000 Active Users / 1,000 New Founders Found & Verified per Month)
- **Vercel Pro (Commercial Use):** **$20.00 USD/month** per deploying seat (`1 TB` Fast Data Transfer + `$20` bundled usage credit) [`https://vercel.com/pricing`].
- **Supabase Pro (Always-On Production DB + `pgvector`):** **$25.00 USD/month** base (`8 GB` DB, `100 GB` storage, `100,000` MAUs, `250 GB` egress, `$10` Micro compute credit included, daily backups, no auto-pause) [`https://supabase.com/pricing`].
- **Commercial Email Discovery + Verification (1,000 new founders/mo):** **$32.50 USD/month amortized** (`$24.50` Hunter Starter + `$8.00` NeverBounce PAYG; or **$49.00–$57.00/mo** monthly plan outlay).
- **Optional LLM Rewrite Tier (if added for tone polish at ~500 tokens/email):** Using cached prompts + pre-extracted facts rather than raw resumes keeps optional API cost under **~$2–$5/month** for 10,000 drafts, though FoundrReach runs cleanly at **$0** inference cost as built.
- **Estimated Production Operating Baseline:** **~$77.50 to $102.00 USD/month** total infrastructure + commercial email tooling.

---

## 8. Limitations and trade-offs

1. **Public Founder Email Sparsity (Anti-Fabrication Trade-off):** Most Indian seed/Series A founders do not list personal email addresses publicly on company websites. Leaving **34 of 46** founder emails as `Unavailable` (and marking **12** company/careers addresses as `Public Company Contact Only`) trades instant "1-click email coverage" for **zero bounced guesses** until the user inputs verified contacts or integrates commercial enrichment.
2. **DNS MX Lookup Does Not Prove Mailbox Existence:** Built-in syntax and `dns.resolveMx` checks confirm domain mail routing at `$0`, but cannot confirm individual mailboxes or distinguish catch-all Google Workspace domains without SMTP verification services (`NeverBounce`, `ZeroBounce`, `Hunter Verifier`).
3. **Rule-Based Resume Parsing vs. OCR/Graphic PDFs:** Deterministic extraction with `unpdf` + `mammoth` guarantees `$0` cost and keeps CVs local, but image-only scanned PDFs or multi-column Canva templates can scramble section ordering. I traded silent heuristic trust for a mandatory **editable confirmation screen** (`ResumeConfirmationPanel`) flagging `uncertain` fields.
4. **Local Transformers.js Model Cold Starts on Serverless Hosts:** `onnxruntime-node` (~287 MB) exceeds Vercel serverless function size limits, so production Vercel builds exclude native ONNX runtime and default to TF-IDF cosine fallback while local Node environments can run full `all-MiniLM-L6-v2` embeddings.
5. **Demo Mode vs. Cross-Device Persistence:** When Supabase env vars are omitted, Demo Mode writes to browser `localStorage` and `.foundrreach-demo-store.json` (in local writable environments), meaning demo edits are device-local unless connected to Supabase.
6. **Manual Reply Tracking Only:** Because the assignment forbids emailing real founders or integrating uncontrolled auto-senders, `Replied` and outbox statuses remain strictly manual / self-test records without Gmail/IMAP inbox polling or open-tracking pixels.

---

## 9. Beyond the product (brownie points)

If I were evolving FoundrReach from an assignment tool into a category-defining product as founder or product owner:

1. **Live Hiring-Intent Signals & `pgvector` Incremental Sync:** Instead of matching only static company descriptions, schedule weekly public-safe crawlers on startup `/careers` pages (Ashby, Lever, Greenhouse) and engineering blogs, storing precomputed `all-MiniLM-L6-v2` vectors in Supabase `pgvector` so recommendations bubble up startups actively hiring for exact user skills *this week*.
2. **Proof-of-Work Artifact Generator (Beyond Cold Emails):** Founders reply faster to candidates who ship value upfront than to well-formatted paragraphs. Add a "1-Hour Technical Tear-Down / Micro-PR Brief" workflow paired with each startup's public SDK/docs (e.g., an integration template for Composio or UI benchmark for Appsmith) attached transparently to the draft.
3. **Gmail / Outlook OAuth Draft Push (`"Create Draft in My Gmail"`):** Avoid SaaS bulk-sending domains and shared-IP spam traps entirely by using user-authorized Gmail / Microsoft Graph draft APIs so users review and hit send directly from their own primary inbox.
4. **Multi-Hop Warm-Path Discovery:** Expand shared-connection checks beyond university & employer tags to match mutual GitHub open-source contributors, hackathon alumni, YC/accelerator cohorts, and investor networks across Proofr's community graph.
5. **Opt-In Startup Founder Office Hours (Distribution Advantage):** Pair candidate cold outreach with curated Indian founder office-hour slots where opted-in Seed/Series A teams specify exact problem statements and preferred contact channels — turning cold outreach into a high-signal two-sided hiring marketplace.
