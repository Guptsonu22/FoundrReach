# Database Sourcing & Dataset Governance (`FoundrReach`)

This document details how FoundrReach compiles, verifies, stores, and serves its Indian startup and founder dataset while maintaining strict provenance and anti-fabrication guarantees.

---

## 1. Dataset Composition & Segregation

FoundrReach strictly separates researched real-world records from synthetic demonstration fixtures:

| Dataset File | Scope | Counts | Role in Application |
| :--- | :--- | :--- | :--- |
| [`data/startups.ts`](../data/startups.ts) | Researched Indian startups | **28 startups** | Primary curated company directory across **5 major Indian tech hubs** (`Bengaluru`, `Delhi NCR`, `Mumbai`, `Chennai`, and `Hyderabad`; `Atlan` spans `Delhi NCR & Bengaluru`) |
| [`data/founders.ts`](../data/founders.ts) | Verified leadership & public contacts | **46 founders** | Primary founder records linked to curated startups via `startupId` |
| [`data/demo-seed.ts`](../data/demo-seed.ts) | Synthetic demonstration data | **2 startups & 2 founders** | Clearly labeled `[Demo]` fixtures used exclusively for safe isolated previews |
| [`data/demo-profile.ts`](../data/demo-profile.ts) | Sample candidate profile | **1 profile** | Default candidate persona loaded when evaluating Demo Mode without uploading a personal resume |

---

## 2. Verification Rules & Null-for-Unknown Policy

Every startup and founder entry in the researched dataset follows three non-negotiable rules:

1. **No Fabricated Contacts or Emails:**
   - If a founder does not have a verified public company or leadership contact address published on an official channel, `publicEmail` is stored strictly as `null` and rendered in the UI as **`Unavailable`**.
   - Across the **46** researched founders, **12** carry a verified **`Public Company Contact Only`** (`publicEmail`), while **34** remain **`Unavailable`** (`null`). No domain/name permutations (e.g., `firstname@company.com`) are auto-generated or presented as real emails.
2. **No Invented Biographies or Profiles:**
   - Public leadership URLs (`publicProfileUrl`) are recorded only when sourced from official team pages, verified company announcements, or accessible public profiles.
   - Across the **46** founders, **30** have verified **`Official Bio`** / public profile URLs and **16** are stored as `null` (**`Unavailable`**).
   - No synthetic founder career stories are generated when matching or drafting outreach.
3. **Explicit Provenance on Every Record:**
   - Every startup and founder carries:
     - `sourceUrl` (publicly accessible company website, leadership page, or press/directory citation)
     - `lastCheckedDate` (verification timestamp)
     - `verificationStatus` (rendered as explicit verification badges in the UI)

---

## 3. PostgreSQL Schema & Migrations

The database layer in [`supabase/migrations/`](../supabase/migrations/) defines eight core relational tables with foreign keys, indexes, check constraints, and Row-Level Security (RLS):

- **Core Tables (`profiles`, `startups`, `founders`, `matches`, `saved_founders`, `email_drafts`, `outreach_events`, `user_settings`)**
- **Migration Files:**
  1. [`supabase/migrations/001_initial_schema.sql`](../supabase/migrations/001_initial_schema.sql) — Creates initial tables, relationships, indexes, validation constraints, and base RLS policies.
  2. [`supabase/migrations/002_phase2_schema_alignment.sql`](../supabase/migrations/002_phase2_schema_alignment.sql) — Aligns schema columns and verification/provenance attributes for the researched dataset and demo separation.
  3. [`supabase/migrations/003_phase4_custom_startup_delete_rls.sql`](../supabase/migrations/003_phase4_custom_startup_delete_rls.sql) — Adds user ownership and `DELETE` RLS support for user-created custom startups.

---

## 4. Verification & Import Scripts

Dataset integrity and database seeding are managed by TypeScript CLI scripts run under Node:

- **`npm run seed:check`** ([`scripts/verify-seed.ts`](../scripts/verify-seed.ts)): Verifies relational integrity (`founder.startupId` references), counts (`28 startups & 46 founders` curated + `2 demo startups & 2 demo founders`), required provenance fields, and null-safety constraints.
- **`npm run seed:attribution`**: Audits and prints source-attribution coverage across the dataset.
- **[`scripts/import-dataset.ts`](../scripts/import-dataset.ts)** & **[`scripts/seed-supabase.ts`](../scripts/seed-supabase.ts)**: Idempotent scripts that upsert the researched startup/founder dataset into a live Supabase PostgreSQL instance when server credentials are configured.

---

## 5. User-Added Custom Startups

In addition to the immutable curated dataset, users in **Discovery** (`/startups`) and Startup Detail (`/startups/[id]`) can create, edit, and remove custom startup entries via `POST`, `PATCH`, and `DELETE` endpoints:

- Custom records preserve user-supplied metadata (`website`, `industry`, `location`, `stage`, `technologies`, `sourceUrl`) and are scoped appropriately under live-mode RLS or the active Demo Mode session store.
- Curated research records remain read-only reference benchmarks so source attribution cannot be accidentally overwritten during normal browsing.

---

## 6. Verified 28-Company Inventory

Full machine-readable provenance is exported to [`data/source-attribution.json`](../data/source-attribution.json) via `npm run seed:attribution`. All **28** researched startups and **46** founders were last checked on **`2026-12-06`**:

| # | Startup | Industry | Location | Verification | Verified Founders Included | Source / Official URL |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | **Sarvam AI** | Artificial Intelligence | Bengaluru, Karnataka | Verified Public Source | Dr. Vivek Raghavan, Dr. Pratyush Kumar | [sarvam.ai](https://www.sarvam.ai) |
| 2 | **Composio** | AI Infrastructure | Bengaluru / San Francisco | Verified Public Source | Soham Ganatra, Karan Vaidya | [composio.dev](https://composio.dev) |
| 3 | **Appsmith** | Developer Tools | Bengaluru, Karnataka | Verified Public Source | Abhishek Nayak, Arpit Mohan | [appsmith.com](https://www.appsmith.com) |
| 4 | **SuperKalam** | EdTech & AI | New Delhi, Delhi | Verified Public Source | Vimal Singh Rathore, Aseem Gupta | [superkalam.com](https://superkalam.com) |
| 5 | **Smallest.ai** | Artificial Intelligence | Bengaluru, Karnataka | Verified Public Source | Sudarshan Kamath, Akshat Mandloi | [smallest.ai](https://smallest.ai) |
| 6 | **100ms** | Developer Tools | Bengaluru, Karnataka | Verified Public Source | Kshitij Gupta, Aniket Behera | [100ms.live](https://www.100ms.live) |
| 7 | **Rocketium** | SaaS & MarTech | Bengaluru, Karnataka | Partially Verified | Satej Sirur | [rocketium.ai](https://rocketium.ai) |
| 8 | **Sprinto** | Cybersecurity & Compliance | Bengaluru / San Francisco | Verified Public Source | Girish Redekar, Raghuveer Kancherla | [sprinto.com](https://sprinto.com) |
| 9 | **Atomicwork** | Enterprise AI | Bengaluru / San Francisco | Verified Public Source | Vijay Rayapati, Kiran Darisi | [atomicwork.com](https://atomicwork.com) |
| 10 | **Atlan** | Data Infrastructure | New Delhi / Bengaluru / San Francisco | Verified Public Source | Prukalpa Sankar, Varun Banka | [atlan.com](https://atlan.com) |
| 11 | **Hasura** | Developer Tools | Bengaluru / San Francisco | Verified Public Source | Tanmai Gopal, Rajoshi Ghosh | [hasura.io](https://hasura.io) |
| 12 | **Postman** | Developer Tools | Bengaluru / San Francisco | Verified Public Source | Abhinav Asthana, Ankit Sobti | [postman.com](https://www.postman.com) |
| 13 | **BrowserStack** | Developer Tools | Mumbai, Maharashtra | Verified Public Source | Ritesh Arora, Nakul Aggarwal | [browserstack.com](https://www.browserstack.com) |
| 14 | **Razorpay** | FinTech | Bengaluru, Karnataka | Verified Public Source | Harshil Mathur, Shashank Kumar | [razorpay.com](https://razorpay.com) |
| 15 | **Zerodha** | FinTech | Bengaluru, Karnataka | Verified Public Source | Nithin Kamath, Dr. Kailash Nadh | [zerodha.com](https://zerodha.com) |
| 16 | **Groww** | FinTech | Bengaluru, Karnataka | Verified Public Source | Lalit Keshre, Neeraj Singh | [groww.in](https://groww.in) |
| 17 | **Setu** | FinTech | Bengaluru, Karnataka | Partially Verified | Sahil Kini | [setu.co](https://setu.co) |
| 18 | **Smallcase** | FinTech | Bengaluru, Karnataka | Verified Public Source | Vasanth Kamath | [smallcase.com](https://smallcase.com) |
| 19 | **Juspay** | FinTech | Bengaluru, Karnataka | Verified Public Source | Vimal Kumar | [juspay.io](https://juspay.io) |
| 20 | **Cashfree Payments** | FinTech | Bengaluru, Karnataka | Verified Public Source | Akash Sinha | [cashfree.com](https://www.cashfree.com) |
| 21 | **Pixxel** | SpaceTech & DeepTech | Bengaluru, Karnataka | Verified Public Source | Awais Ahmed, Kshitij Khandelwal | [pixxel.space](https://www.pixxel.space) |
| 22 | **Agnikul Cosmos** | SpaceTech & DeepTech | Chennai, Tamil Nadu | Verified Public Source | Srinath Ravichandran | [agnikul.in](https://agnikul.in) |
| 23 | **Skyroot Aerospace** | SpaceTech & DeepTech | Hyderabad, Telangana | Verified Public Source | Pawan Kumar Chandana | [skyroot.in](https://skyroot.in) |
| 24 | **Exponent Energy** | CleanTech & EV | Bengaluru, Karnataka | Verified Public Source | Arun Vinayak | [exponent.energy](https://www.exponent.energy) |
| 25 | **Ather Energy** | CleanTech & EV | Bengaluru, Karnataka | Verified Public Source | Tarun Mehta | [atherenergy.com](https://www.atherenergy.com) |
| 26 | **Qure.ai** | HealthTech & AI | Mumbai, Maharashtra | Verified Public Source | Prashant Warier, Dr. Pooja Rao | [qure.ai](https://qure.ai) |
| 27 | **Orangewood Labs** | Robotics & AI | Noida, Uttar Pradesh | Partially Verified | Abhinav Kumar Das | [orangewood.co](https://www.orangewood.co) |
| 28 | **Neysa** | AI Infrastructure | Mumbai, Maharashtra | Verified Public Source | Sharad Sanghi, Anindya Das | [neysa.ai](https://neysa.ai) |

---

## Related Documentation

- [Methodology & Product Analysis](./METHODOLOGY.md)
- [System Architecture](./ARCHITECTURE.md)
- [Setup & Environment Guide](./SETUP.md)
