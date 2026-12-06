import { createClient } from "@supabase/supabase-js";
import { DEMO_SEED_FOUNDERS, DEMO_SEED_STARTUPS } from "../data/demo-seed.ts";
import { SEED_FOUNDERS } from "../data/founders.ts";
import { SEED_STARTUPS } from "../data/startups.ts";

async function seedSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const includeDemo = process.argv.includes("--include-demo");

  if (!url || !serviceKey) {
    console.error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. Set them in your environment before running this seed script."
    );
    process.exit(1);
  }

  const supabase = createClient(url, serviceKey, {
    auth: { persistSession: false },
  });

  const startupsToSeed = includeDemo
    ? [...SEED_STARTUPS, ...DEMO_SEED_STARTUPS]
    : SEED_STARTUPS;
  const foundersToSeed = includeDemo
    ? [...SEED_FOUNDERS, ...DEMO_SEED_FOUNDERS]
    : SEED_FOUNDERS;

  const startupRows = startupsToSeed.map((s) => ({
    id: s.id,
    slug: s.slug,
    name: s.name,
    official_website: s.officialWebsite,
    industry: s.industry,
    sub_sector: s.subSector,
    headquarters: s.headquarters,
    india_hub: s.indiaHub,
    description: s.description,
    stage: s.stage,
    funding_summary: s.fundingSummary,
    technologies: s.technologies,
    hiring_relevance: s.hiringRelevance,
    careers_url: s.careersUrl ?? null,
    public_contact_email: s.publicContactEmail ?? null,
    source_urls: s.sourceUrls,
    data_last_checked: s.dataLastChecked,
    data_confidence: s.dataConfidence,
    verification_status: s.verificationStatus ?? "Verified Public Source",
    is_sample_seed: s.isSampleSeed,
    is_demo_data: Boolean(s.isDemoData),
  }));

  const { error: startupErr } = await supabase
    .from("startups")
    .upsert(startupRows, { onConflict: "id" });

  if (startupErr) {
    console.error("Failed to seed startups:", startupErr.message);
    process.exit(1);
  }

  const founderRows = foundersToSeed.map((f) => ({
    id: f.id,
    startup_id: f.startupId,
    full_name: f.fullName,
    first_name: f.firstName,
    role: f.role,
    public_profile_url: f.publicProfileUrl ?? null,
    profile_availability: f.profileAvailability,
    education_summary: f.educationSummary ?? null,
    prior_companies: f.priorCompanies,
    background_summary: f.backgroundSummary,
    domain_focus: f.domainFocus,
    public_email: f.publicEmail ?? null,
    email_availability: f.emailAvailability,
    email_verification_status: f.emailVerificationStatus,
    email_discovery_method: f.emailDiscoveryMethod,
    email_source_url: f.emailSourceUrl ?? null,
    mx_records_summary: f.mxRecordsSummary ?? null,
    source_urls: f.sourceUrls,
    data_last_checked: f.dataLastChecked,
    data_confidence: f.dataConfidence,
    verification_status: f.verificationStatus ?? "Verified Public Source",
    is_custom: false,
    is_demo_data: Boolean(f.isDemoData),
  }));

  const { error: founderErr } = await supabase
    .from("founders")
    .upsert(founderRows, { onConflict: "id" });

  if (founderErr) {
    console.error("Failed to seed founders:", founderErr.message);
    process.exit(1);
  }

  console.log(
    `Successfully seeded ${startupRows.length} startups and ${founderRows.length} founders into Supabase (includeDemo=${includeDemo}).`
  );
}

void seedSupabase();
