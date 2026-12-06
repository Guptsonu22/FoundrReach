# FoundrReach Methodology Document

**Project:** FoundrReach ("Discover founders. Build connections. Get opportunities.")  
**Role Context:** Proofr Full-Stack Tech. Internship (Founding Engineer Track) Assignment  
**Last Checked:** 6 December 2026

---

## 1. Approach

The brief asked for an original cold-emailing tool inspired by the product flow of Mapped (`mpped.com`), adapted from investment banking to **Indian startups and their founders**, built without paid LLM APIs and without scraping against site rules or sending emails to real founders.

### Problem Understanding
Early-career engineers and builders trying to break into high-ownership Indian startups face three real bottlenecks:
1. **Generic outreach fails:** Copy-pasted messages ignore what a startup actually builds, what stack it runs, and what the founder's own technical background is.
2. **Discovery is fragmented:** Curated lists often lack founder context, verification metadata, or transparent sources.
3. **Automation creates hallucination and spam risk:** Naive LLM wrappers invent fake shared interests, guess unverified founder emails, and risk emailing real people prematurely.

### What Was Built (From Minimal Brief to Working Product)
Instead of a UI prototype, I built **FoundrReach**, a full-stack Next.js App Router + TypeScript workspace supporting dual persistence (Supabase PostgreSQL + Auth when configured, and zero-key Demo Mode with browser persistence out of the box):
- **Onboarding & Resume Parsing (`/onboarding`, `/profile`):** Parses PDF (`unpdf`), DOCX (`mammoth`), and TXT resumes server-side, extracts structured fields via deterministic rules, explicitly flags uncertain extractions, and requires user review before saving.
- **Researched Indian Startup & Founder Pool (`/startups`, `/founders`, `/founders/[id]`):** Indexes 28 real Indian startups and 46 founders across Bengaluru, Mumbai, Delhi NCR, Hyderabad, and Chennai, with stored source URLs and confidence levels.
- **Weighted AI Matching Engine (`/recommendations`):** Scores compatibility across semantic similarity (`Xenova/all-MiniLM-L6-v2` via Transformers.js, with deterministic TF-IDF cosine fallback), skill overlap, industry/interest overlap, and location/career fit, exposing supporting evidence per match.
- **Grounded Email Studio & Safe Test Send (`/email-studio`):** Generates 80 to 150 word personalized drafts in `Professional`, `Friendly`, or `Direct` tones strictly from verified profile and startup facts, lists every fact cited, checks syntax + live DNS MX records, and locks test sends exclusively to `TEST_EMAIL_TO` (or a clearly labeled Simulated Outbox when SMTP is unconfigured).
- **Outreach Pipeline & Analytics (`/outreach`, `/dashboard`):** Tracks statuses (`Saved`, `Draft`, `Ready for review`, `Test sent`, `Follow-up planned`, `Replied` manual-only, `Archived`), notes, follow-up dates, activity timelines, and live Recharts distributions.

---

## 2. Data sourcing

### How the Indian Startup Database Was Sourced
I researched **28 Indian startups** and **46 founders** manually from publicly accessible, terms-compliant sources (checked 6 December 2026):
- **Official company websites and careers/contact pages:** e.g., `sarvam.ai`, `composio.dev`, `appsmith.com`, `superkalam.com`, `smallest.ai`, `100ms.live`, `sprinto.com`, `atomicwork.com`, `atlan.com`, `hasura.io`, `postman.com`, `browserstack.com`, `razorpay.com`, `zerodha.com`, `groww.in`, `setu.co`, `smallcase.com`, `juspay.io`, `cashfree.com`, `pixxel.space`, `agnikul.in`, `skyroot.in`, `exponent.energy`, `atherenergy.com`, `qure.ai`, `orangewood.co`, `neysa.ai`, and `rocketium.ai`.
- **Public accelerator & institutional portfolio references:** Y Combinator company directory (`SuperKalam` W23, `Orangewood Labs` W18, `Cashfree` S17, `Razorpay` W15), Peak XV Partners, Lightspeed, Blume Ventures, Accel, and 3one4 Capital public announcements.
- **Public founder bios & editorial interviews:** Verified educational backgrounds and prior companies (e.g., IIT Bombay, IIT Madras, IIT Kharagpur, IIT Roorkee, IIT Guwahati, BITS Pilani, IIIT Hyderabad, ISRO, Disney+ Hotstar, Razorpay, Freshworks, Flipkart).

### Selection Criteria ("Startups I Would Want to Work At")
I deliberately chose a cross-section of engineering-heavy, product-led Indian companies where a founding or full-stack engineer can make high-leverage impact:
1. **AI & Agent Infrastructure:** Sarvam AI, Composio, Smallest.ai, Neysa, SuperKalam.
2. **Developer Tools & Open Source:** Appsmith, Hasura, Postman, 100ms, BrowserStack.
3. **B2B SaaS & Data Infra:** Sprinto, Atomicwork, Atlan, Rocketium.
4. **FinTech & Financial Infrastructure:** Razorpay, Zerodha, Groww, Setu, Smallcase, Juspay, Cashfree Payments.
5. **DeepTech, SpaceTech, EV & Robotics:** Pixxel, Agnikul Cosmos, Skyroot Aerospace, Exponent Energy, Ather Energy, Qure.ai, Orangewood Labs.

### Data Integrity & Anti-Fabrication Rules
- **No scraped behind-login data or bots violating `robots.txt` / ToS.**
- **Every startup and founder record stores `sourceUrls`, `dataLastChecked`, and `dataConfidence`.**
- **No guessed personal emails:** Where only a company contact/hiring inbox is publicly listed (e.g., `join@pixxel.space`, `humancapital@agnikul.in`, `support@composio.dev`, `sales@appsmith.com`, `contact@exponent.energy`, `support@hasura.io`, `support@zerodha.com`), it is explicitly labeled `Public Company Contact Only`. All others are marked `Unavailable` until a user records a verified public source.

See [DATABASE_SOURCING.md](./DATABASE_SOURCING.md) for the complete dataset inventory.

---

## 3. Email-finding method

### Practical Workflow in FoundrReach
Because guessing `firstname@company.com` creates bounces and damages domain reputation, FoundrReach separates **discovery**, **verification**, and **test safety**:

1. **Tier 1 (Free Public Channels First):** Check official startup `/contact`, `/careers`, `/about`, and `/legal` or privacy policy pages, plus public GitHub/personal blogs linked from official team bios. Record the exact source URL and discovery method (`Official Website`, `Careers Page`, `Public Press / Directory`, or `Manual Research`).
2. **Tier 2 (Built-in Zero-Cost Verification):** When a user enters a researched email in `/founders/[id]`, `lib/email/verifier.ts` runs:
   - RFC-style syntax validation, disposable domain detection, and role-inbox detection (`support@`, `careers@`, `join@`, etc.).
   - Live Node.js DNS `resolveMx(domain)` lookup checking whether the domain publishes valid MX mail exchangers.
   - Assigns an honest status: `Unknown`, `Syntax Valid`, `MX Validated`, `Provider Verified`, or `Risky`.
   - Explicitly displays the limitation: *"MX validation confirms the domain accepts mail; it does not prove an individual mailbox exists."*
3. **Tier 3 (Optional Commercial Verification at Scale):** FoundrReach includes an opt-in adapter boundary (`EMAIL_VERIFIER_PROVIDER` / `EMAIL_VERIFIER_API_KEY`, disabled by default) for SMTP-level verification APIs if deployed commercially later. Note that catch-all domains (common on Google Workspace startups) still cannot be verified 100% by SMTP probes alone without sending.

### Cost per 1,000 Founders (Sourced Pricing, Accessed 6 December 2026)
Breaking costs down cleanly into **Discovery Credits**, **Verification Credits**, **Enrichment Costs**, and **Manual Research Time**:

| Cost Category | Option A: Free / Manual Lean Stack | Option B: Hunter.io + NeverBounce | Option C: Apollo.io + ZeroBounce |
| :--- | :--- | :--- | :--- |
| **Discovery Credits** (1,000 founders) | **$0** (Public team/careers pages + YC/VC directories) | **~$24.50** amortized on Hunter Starter ($49/mo for 2,000 credits; 1 credit = 1 email find; `hunter.io/pricing`) | **~$19.60** amortized on Apollo Basic ($49/user/mo annual = 2,500 credits/mo; 1 credit = 1 email unlock; `apollo.io/pricing`) |
| **Verification Credits** (1,000 checks) | **$0** (Built-in syntax + Node DNS MX check) | **$8.00** via NeverBounce Pay-As-You-Go ($8 per 1,000 verifications; `neverbounce.com/pricing`) or **$3.90/1k** via MillionVerifier ($39 min 10k pack) | **~$12.90 to $19.50/1k** via ZeroBounce (minimum PAYG tier is 2,000 credits for $39 = $19.50/1k; 10k tier = $129 = $12.90/1k; `zerobounce.net`) |
| **Enrichment Costs** | **$0** (Public press & founder bios) | **$0 to $15** (Role/company verification; Apollo phone unlocks cost ~8 credits extra) | Included in Apollo seat for basic company/role fields |
| **Manual Research Time** | **~50 to 65 hours** (~3 to 4 min/founder sourcing & QA) | **~4 to 8 hours** verifying role accuracy and source links | **~3 to 5 hours** spot-checking bounce risk and recent role changes |
| **Estimated Cash Cost / 1,000 Founders** | **$0 cash** | **~$32.50 to $49+ cash** (depending on monthly plan utilization) | **~$32.50 to $49+/mo seat** (or **$0/mo** using Apollo 75 + ZeroBounce 100 free monthly credits for small batches) |

---

## 4. Matching and personalisation

### Multi-Dimensional Weighted Scoring (`lib/scoring/matcher.ts`)
Rather than black-box ranking, FoundrReach computes a transparent `0-100` score across four configurable dimensions (weights normalized automatically):
- **50% Semantic Similarity:** Compares a rich text representation of the user's headline, skills, technologies, projects, experience, and career goals against the startup's description, sector, technologies, hiring relevance, and founder background.
  - Primary engine: Local `@huggingface/transformers` running `Xenova/all-MiniLM-L6-v2` (mean pooling + L2 normalization -> cosine similarity) with in-memory vector caching and an 8-second timeout guard.
  - Automatic Fallback: Deterministic **TF-IDF + domain synonym normalization** (`nextjs` -> `next.js`, `genai` -> `generative ai`, `bangalore` -> `bengaluru`) cosine similarity whenever local embeddings are disabled or unavailable offline. The UI always discloses which engine computed the score (`all-MiniLM-L6-v2` vs `tfidf-cosine-fallback`).
- **25% Skill Overlap:** Normalized matching between user `skills + technologies` and startup `technologies + founder domainFocus + description`, returning exact `overlappingSkills`.
- **15% Industry & Interest Overlap:** Evaluates alignment between user `interests` and `careerGoals` keywords versus startup `industry`, `subSector`, and `domainFocus`.
- **10% Location & Career Preference Fit:** Scores alignment on `preferredLocations` (`Bengaluru`, `Mumbai`, `Delhi NCR`, `Hyderabad`, `Chennai`, `Remote`), `preferredStages` (`Seed`, `Series A`, etc.), `preferredRoles`, and factual shared-institution signals (e.g., matching `IIT Bombay` in both user and founder education).

### Grounded Personalisation (`lib/ai/email-generator.ts`)
To prevent hallucinated flattery or fabricated commonalities:
- Emails are composed deterministically from **verified facts only** (`User Profile`, `Founder Record`, `Startup Record`), returning an explicit `factsUsed` citation array displayed beside the editor.
- Supports three tones (`Professional`, `Friendly`, `Direct`) targeting 80 to 150 words with live word-count feedback.
- If the user's profile lacks verified background fields (skills, university, projects, or experience), the generator produces an **explicit fallback template** with `[Please add 1-2 sentences...]` placeholders and surfaces a visible warning instead of inventing experience.

---

## 5. Tools and AI used

- **Open-Source ML & NLP:**
  - `@huggingface/transformers` (`Xenova/all-MiniLM-L6-v2` quantized feature-extraction pipeline) for local semantic embeddings at $0 inference cost.
  - Custom TF-IDF vectorizer & synonym normalizer (`lib/scoring/tfidf.ts`) for instant offline semantic fallback.
  - Deterministic rule-based CV parser (`lib/parsing/resume-parser.ts`) extracting emails, institutions, graduation years, 65+ technical/product skills, organizations, and projects without external LLM API calls.
- **Document & Email Tooling:**
  - `unpdf` for server-side PDF text extraction, `mammoth` for DOCX text extraction.
  - `node:dns/promises` for live MX record validation and `nodemailer` for opt-in SMTP test delivery.
- **UI & Visualization:**
  - Next.js App Router, Tailwind CSS, Radix UI / shadcn-style primitives, Lucide icons, and Recharts.
- **Engineering Workflow:**
  - Built iteratively phase-by-phase with TypeScript strict mode (`tsc --noEmit`), ESLint, and Vitest automated tests covering scoring, grounded email generation, resume validation, and recipient safety guardrails.

---

## 6. Tech stack and architecture

- **Frontend:** Next.js 16 App Router, React 19, TypeScript, Tailwind CSS, Radix UI (`dialog`, `select`, `tabs`, `switch`, `label`), Lucide Icons, Recharts.
- **Backend:** Next.js Route Handlers (`app/api/**`) with Zod v4 request validation, modular `lib/` services, and a unified repository layer (`lib/database/repository.ts`).
- **Database & Auth:** Supabase PostgreSQL + Row Level Security (`supabase/migrations/001_initial_schema.sql`) + Supabase Auth via `@supabase/ssr`, paired with an automatic zero-config **Demo Mode** (`lib/database/demo-store.ts` + browser `localStorage` persistence via `hooks/use-foundrreach.tsx`).
- **Safety Boundary:** `lib/email/test-sender.ts` rejects any email matching a directory startup/founder address (`403 Forbidden`) and rejects any recipient not matching `process.env.TEST_EMAIL_TO` (or simulated Demo self-preview when SMTP is unconfigured).

See [ARCHITECTURE.md](./ARCHITECTURE.md) for the full system diagram and data flows.

---

## 7. Costs

### Assignment / MVP Operating Cost (Current)
- **LLM APIs:** **$0/month** (zero paid LLM APIs used; embeddings & rules run locally).
- **Email Verification:** **$0/month** (built-in syntax + DNS MX checks).
- **Email Sending:** **$0/month** (Simulated Outbox or user's existing SMTP test account to `TEST_EMAIL_TO`).
- **Hosting & Database (Hobby / Free Tiers, Dec 2026):**
  - **Vercel Hobby:** $0/month (non-commercial personal/assignment use, 100 GB Fast Data Transfer; `vercel.com/pricing`).
  - **Supabase Free:** $0/month (2 projects, 500 MB database, 1 GB storage, 50,000 MAUs, 5 GB egress; note projects pause after 7 days of inactivity; `supabase.com/pricing`).
  - **Total MVP Run Cost:** **$0/month**.

### Projected Cost at Production Scale (1,000 Active Users / 10,000 Founders)
- **Vercel Pro:** **$20/month** per developer seat (includes $20 usage credit and 1 TB Fast Data Transfer for commercial apps).
- **Supabase Pro:** **$25/month** base per project (8 GB DB, 100 GB storage, 100,000 MAUs, 250 GB egress, daily backups, no auto-pausing).
- **Optional Email Verification & Enrichment (1,000 new founders/mo):** **~$32.50 to $49/month** (e.g., Hunter Starter / Apollo Basic + NeverBounce PAYG).
- **Optional Precomputed Embeddings:** Precomputing `all-MiniLM-L6-v2` vectors into `pgvector` at ingest time eliminates per-request inference compute, keeping CPU usage near zero.
- **Total Production Baseline:** **~$77.50 to $94/month** (excluding optional LLM polishing APIs if added later).

---

## 8. Limitations and trade-offs

1. **Email Availability on Seed Records:** Many Indian startups do not publish personal founder emails publicly. Out of honesty and anti-fabrication discipline, personal founder emails are marked `Unavailable` unless publicly published or researched by the user, rather than guessing `first@domain.com`.
2. **MX Checks vs. Mailbox Verification:** Built-in DNS MX validation proves a domain has mail servers, not that a specific inbox exists or is non-catch-all. Real deliverability verification requires SMTP probes (which risk IP blocking from residential/serverless hosts) or a dedicated verification API.
3. **Rule-Based Resume Parsing:** Deterministic regex/dictionary parsing works offline for $0 with zero privacy leakage, but struggles with multi-column graphic PDFs or scanned image resumes (where OCR is not bundled). Flagging uncertain extractions and allowing manual edits mitigates silent corruption.
4. **Demo Mode Persistence vs. Production DB:** Without Supabase credentials, user edits persist in browser `localStorage` and local server store (`.foundrreach-demo-store.json` when writable), which is per-browser rather than cross-device cloud storage.
5. **Transformers.js Cold Start:** Downloading and loading `Xenova/all-MiniLM-L6-v2` on first serverless cold start can exceed timeout budgets on constrained hosts; the 8-second timeout + TF-IDF fallback ensures the UI stays responsive, trading dense semantic recall for speed when fallback triggers.

---

## 9. Beyond the product (brownie points)

If I were taking FoundrReach from an assignment MVP to a category-defining product as founder/product owner:

1. **PGVector + Triggered Incremental Refresh:** Move embeddings directly into Supabase `pgvector` with precomputed founder/company vectors and async background jobs refreshing startup hiring signals (new job boards on Ashby/Lever/Greenhouse, product launches, and engineering blog posts) so outreach angles reference *recent shipped features* instead of static descriptions.
2. **Warm-Path & Alumni Graph:** Detect second-degree overlaps beyond school names (shared open-source repo stars/contributors, hackathon alumni, prior startup overlap, mutual Angel/YC cohorts) to turn cold emails into warm contextual notes.
3. **Human-in-the-Loop Gmail / Outlook OAuth Draft Sync:** Instead of being yet another bulk-spam sequencer, connect via official Gmail/Microsoft Graph OAuth with `"Create Draft in My Gmail"` so founders receive genuinely individualized 1-to-1 messages sent from the candidate's own primary inbox with zero deliverability penalty.
4. **Reply-Quality & Response Loop Coaching:** Analyze why certain cold emails get replies (subject conciseness, concrete shipped artifact link, timing by IST founder hours, role specificity) and offer real-time grounded feedback before the candidate hits send.
5. **Verified Hiring-Signal Feed for Indian Seed/Series A Teams:** Partner directly with early-stage Indian founders and funds (similar to Proofr's distribution-first talent network) so founders opt into sharing their preferred outreach channel, current high-priority technical problems, and 15-minute office-hour slots.
