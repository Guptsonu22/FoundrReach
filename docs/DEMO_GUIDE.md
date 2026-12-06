# Interactive Demo Walkthrough Guide (`FoundrReach`)

Follow this end-to-end walkthrough to demonstrate every verified capability in FoundrReach using either **Demo Mode** (zero credentials required) or **Supabase Live Mode**.

---

## 1. Launch Demo Workspace (`/` -> `/dashboard`)
1. Start the app locally (`npm run dev`) and visit `http://localhost:3000`.
2. Click **Open Demo Workspace** (or **Launch Demo** in the top navigation bar) to initialize a Demo Mode session pre-loaded with the sample candidate profile ([`data/demo-profile.ts`](../data/demo-profile.ts)), **28** researched Indian startups, and **46** verified founders.
3. Review the **Outreach Workspace Dashboard** (`/dashboard`), which computes all six KPIs live from your active session records:
   - **Total Startups**
   - **Total Founders**
   - **Recommended Founders** (`50%+` compatibility)
   - **Saved Founders**
   - **Draft Emails**
   - **Test Sends** (split between SMTP and simulated outbox)

---

## 2. Candidate Onboarding & Resume Confirmation (`/onboarding` & `/profile`)
1. Navigate to **Onboarding** (`/onboarding`). Inspect the live **Profile Completion** card showing missing vs. completed checklist fields.
2. Upload a **PDF**, **DOCX**, or **TXT** resume (`<= 5 MB`), or click **Edit Profile Manually** to tailor skills, preferred roles, and preferred Indian cities directly.
3. After parsing a resume, inspect **Review Extracted Details from `<file>`** (`ResumeConfirmationPanel`):
   - Every extracted skill (matched against the 66-skill catalog), education entry, work experience, prior company, and project is editable before saving.
   - Missing resume fields remain blank and are never invented.
   - Click **Inspect Extracted Text** to verify raw parser output, then click **Confirm & Apply to Profile** (or **Discard Extraction**).
4. Click **Save Profile & View Ranked Founders** to persist your verified profile and recompute matches.

---

## 3. Startup & Founder Discovery (`/startups`, `/startups/[id]`, `/founders`, `/founders/[id]`)
1. Open **Startups** (`/startups`) and test multi-facet filtering: keyword search, **Industry**, **Location**, **Company Stage**, and **Technology** tags.
2. Open any company card (`/startups/[id]`) to view its verified description, technology stack, public source citations, verification status, and linked founders.
3. Optionally create a custom startup entry in `/startups` (with required website and verification source URL); on its `/startups/[id]` detail page, test inline **Edit** and **Delete** controls.
4. Open **Founders** (`/founders`) or any founder profile (`/founders/[id]`) to inspect:
   - Verified role, **Official Bio** link (or **Unavailable** when not publicly available)
   - **Public Company Contact Only** email status (or **Unavailable** when `null`)
   - Source citations, last-checked dates, and one-click bookmarking into Outreach Tracking.

---

## 4. Hybrid AI Ranking & Tunable Weights (`/recommendations`)
1. Open **Recommendations** (`/recommendations`).
2. Inspect the active engine badge (`all-MiniLM-L6-v2` when local embeddings run, or `tfidf-fallback` if offline/disabled) and the active normalized weight summary (default: **50% semantic, 25% skills, 15% industry/interest, 10% location/career fit**).
3. Click **Configure Weights** to adjust scoring weights and apply updated rankings live.
4. For each ranked founder, expand/inspect the match percentage, compatibility category (**Strong Match**, **Good Fit**, **Moderate Fit**, or **Low Compatibility**), overlapping skills, startup details, shared interests, and evidence-backed score explanation.

---

## 5. Grounded Cold Email Studio & Safe Test Send (`/email-studio`)
1. Open **Email Studio** (`/email-studio`) or click a founder's Email Studio action from `/recommendations`, `/founders/[id]`, or `/outreach`.
2. Switch between **Professional**, **Friendly**, and **Direct** tones and edit or regenerate the email subject and body.
3. Inspect the right-hand verification panels:
   - **Transparent Personalization Facts**: Shows only verified candidate-founder overlap (e.g., matching technical skills, industry alignment, shared prior company, or shared institution) with explicit provenance labels — never fabricated accomplishments.
   - **Contact Discovery & Verification**: Shows whether a founder's public contact exists (`Unavailable` vs. `Public Company Contact Only`), email syntax check, and DNS **MX Validated** status (alongside the disclosure that MX lookup does not verify an active mailbox).
4. Save drafts (appears under **Saved Drafts** and updates draft status cleanly) or execute a safe test send:
   - Clicking **Simulate Test Send to Outbox** (or **Send Test Email via SMTP** when `SMTP_*` + `TEST_EMAIL_TO` are set) sends strictly to your configured test/profile address.
   - Attempting to send to any seeded or user-added startup/founder email address is blocked with **HTTP 403**.

---

## 6. Outreach CRM Pipeline & Data Transparency (`/outreach`, `/data-sourcing`, `/settings`)
1. Open **Outreach** (`/outreach`) and walk a saved founder across statuses (**Saved**, **Draft**, **Ready for Review**, **Test Sent**, **Follow-up Planned**, **Replied (Manual)**, **Archived**).
2. Add outreach notes, set a **Next follow-up date**, and inspect both the diff-logged activity timeline and per-founder **Email History** (saved drafts + test outbox items). Notice that **Replied (Manual)** is explicitly user-updated rather than automated inbox polling.
3. Open **Data Sourcing** (`/data-sourcing`) and **Settings** (`/settings`) to review live dataset verification coverage, cost methodology per 1,000 founders, and active runtime mode/safety controls.
