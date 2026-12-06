# FoundrReach Live Demo Guide

Use this 5-minute walkthrough script during a live product evaluation or technical walkthrough.

---

## Step 1: Landing & Demo Authentication
1. Visit `/` (`http://localhost:3000`) to inspect the landing overview.
2. Click **Open Demo Workspace** (or go to `/login` and click **Continue in Demo Mode**).
3. Note the amber **Demo Mode** banner confirming that the app runs with zero external API keys and clearly distinguishes simulated behavior from production PostgreSQL.

## Step 2: Upload Resume & Review Extracted Facts (`/onboarding`)
1. Navigate to **Onboarding & Resume** -> **2. Resume & Details**.
2. Upload a `.pdf`, `.docx`, or `.txt` resume (under 5 MB).
3. Point out how the parser flags uncertain fields (`Review needed`) instead of silently trusting regex heuristics.
4. Edit or add skills/technologies/goals and click **Save Background & Open AI Matches**.

## Step 3: Inspect AI Ranking & Compatibility Evidence (`/recommendations` & `/founders/[id]`)
1. On **AI Matches**, notice the active engine badge (`all-MiniLM-L6-v2` or `tfidf-cosine-fallback`) and the 4-dimension score breakdown (`Semantic`, `Skills`, `Industry / Interest`, `Location / Career`).
2. Click **Evidence** on a top founder (for example, *Soham Ganatra at Composio* or *Dr. Vivek Raghavan at Sarvam AI*) to open `/founders/[id]`.
3. Inspect stored source URLs, company details, and the **Email Discovery & Verification Workflow**.
4. Test the verification panel by entering an official domain address (such as `support@composio.dev`) and clicking **Check MX** to show live DNS MX host resolution alongside the honest disclaimer.

## Step 4: Generate Grounded Email & Safe Test Send (`/email-studio`)
1. Click **Generate Personalized Email**.
2. Toggle between **Professional**, **Friendly**, and **Direct** tones; inspect **Verified Facts Used** on the right panel to confirm zero hallucinated claims.
3. Click **Save Draft** and switch to **Preview**.
4. In **Safe Test-Send Workflow**, demonstrate safety by trying to send to a founder email (server blocks it with `403 Forbidden`), then test-send to your own profile/allowlisted email to log an entry in **Test-Send Outbox History**.

## Step 5: Track Outreach & View Analytics (`/outreach` & `/dashboard`)
1. Open **Outreach Tracker** (`/outreach`), update the founder's status (e.g., `Follow-up planned`), set a follow-up date, add notes, and inspect the **Activity Timeline**.
2. Visit **Dashboard** (`/dashboard`) to see updated live counts, match distribution charts, and recent activity.
3. Visit **Data & Email Method** (`/data-sourcing`) and **Settings** (`/settings`) to tune matching weights and review cost-per-1,000-founders analysis.
