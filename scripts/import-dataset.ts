import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { SEED_FOUNDERS } from "../data/founders.ts";
import { SEED_STARTUPS } from "../data/startups.ts";

export const importDatasetSchema = z.object({
  startups: z.array(
    z.object({
      id: z.string().min(2),
      slug: z.string().min(2),
      name: z.string().min(2),
      officialWebsite: z.string().url(),
      industry: z.string().min(2),
      subSector: z.string().default(""),
      headquarters: z.string().min(2),
      indiaHub: z.string().default(""),
      description: z.string().min(10),
      stage: z.string().min(2),
      fundingSummary: z.string().default(""),
      technologies: z.array(z.string()).default([]),
      hiringRelevance: z.string().default(""),
      careersUrl: z.string().url().nullable().optional(),
      publicContactEmail: z.string().email().nullable().optional(),
      sourceUrls: z.array(z.string().url()).min(1),
      dataLastChecked: z.string().min(8),
      dataConfidence: z.enum(["high", "medium", "low"]),
      verificationStatus: z
        .enum([
          "Verified Public Source",
          "Partially Verified",
          "Unverified",
          "Demo Sample",
        ])
        .default("Verified Public Source"),
      isDemoData: z.boolean().default(false),
    })
  ),
  founders: z.array(
    z.object({
      id: z.string().min(2),
      startupId: z.string().min(2),
      fullName: z.string().min(2),
      firstName: z.string().min(1),
      role: z.string().min(2),
      publicProfileUrl: z.string().url().nullable().optional(),
      profileAvailability: z
        .enum(["Official Bio", "Public Reference", "Unavailable"])
        .default("Unavailable"),
      educationSummary: z.string().nullable().default(null),
      priorCompanies: z.array(z.string()).default([]),
      backgroundSummary: z.string().default(""),
      domainFocus: z.array(z.string()).default([]),
      publicEmail: z.string().email().nullable().optional(),
      emailAvailability: z
        .enum([
          "Public Company Contact Only",
          "Public Founder Email",
          "Unavailable",
          "User Researched",
        ])
        .default("Unavailable"),
      emailVerificationStatus: z
        .enum([
          "Unknown",
          "Syntax Valid",
          "MX Validated",
          "Provider Verified",
          "Risky",
        ])
        .default("Unknown"),
      emailDiscoveryMethod: z
        .enum([
          "Official Website",
          "Careers Page",
          "Public Press / Directory",
          "Manual Research",
          "Unavailable",
        ])
        .default("Unavailable"),
      emailSourceUrl: z.string().url().nullable().optional(),
      sourceUrls: z.array(z.string().url()).min(1),
      dataLastChecked: z.string().min(8),
      dataConfidence: z.enum(["high", "medium", "low"]),
      verificationStatus: z
        .enum([
          "Verified Public Source",
          "Partially Verified",
          "Unverified",
          "Demo Sample",
        ])
        .default("Verified Public Source"),
      isDemoData: z.boolean().default(false),
    })
  ),
});

export function validateImportPayload(raw: unknown) {
  return importDatasetSchema.safeParse(raw);
}

async function runCli() {
  const args = process.argv.slice(2);
  const fileIdx = args.indexOf("--file");
  const exportIdx = args.indexOf("--export-attribution");

  if (exportIdx >= 0) {
    const outPath = path.join(process.cwd(), "data", "source-attribution.json");
    const attribution = SEED_STARTUPS.map((s) => ({
      startupId: s.id,
      name: s.name,
      officialWebsite: s.officialWebsite,
      industry: s.industry,
      location: s.headquarters,
      verificationStatus: s.verificationStatus,
      dataLastChecked: s.dataLastChecked,
      sourceUrls: s.sourceUrls,
      founders: SEED_FOUNDERS.filter((f) => f.startupId === s.id).map((f) => ({
        founderId: f.id,
        fullName: f.fullName,
        role: f.role,
        publicProfileUrl: f.publicProfileUrl ?? null,
        sourceUrls: f.sourceUrls,
        verificationStatus: f.verificationStatus,
      })),
    }));
    fs.writeFileSync(outPath, JSON.stringify(attribution, null, 2), "utf-8");
    console.log(`Exported source attribution for ${attribution.length} startups to ${outPath}`);
    return;
  }

  if (fileIdx < 0 || !args[fileIdx + 1]) {
    console.log(
      "Usage:\n  node --experimental-strip-types scripts/import-dataset.ts --file <dataset.json> [--dry-run]\n  node --experimental-strip-types scripts/import-dataset.ts --export-attribution"
    );
    return;
  }

  const jsonPath = path.resolve(process.cwd(), args[fileIdx + 1]);
  const raw = JSON.parse(fs.readFileSync(jsonPath, "utf-8"));
  const parsed = validateImportPayload(raw);
  if (!parsed.success) {
    console.error("Dataset validation failed:", parsed.error.issues);
    process.exit(1);
  }

  if (args.includes("--dry-run") || !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    console.log(
      `Dry-run / validation passed for ${parsed.data.startups.length} startups and ${parsed.data.founders.length} founders.`
    );
    return;
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false } }
  );

  const { error: sErr } = await supabase.from("startups").upsert(
    parsed.data.startups.map((s) => ({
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
      verification_status: s.verificationStatus,
      is_sample_seed: false,
      is_demo_data: s.isDemoData,
    })),
    { onConflict: "id" }
  );
  if (sErr) {
    console.error("Failed importing startups:", sErr.message);
    process.exit(1);
  }

  const { error: fErr } = await supabase.from("founders").upsert(
    parsed.data.founders.map((f) => ({
      id: f.id,
      startup_id: f.startupId,
      full_name: f.fullName,
      first_name: f.firstName,
      role: f.role,
      public_profile_url: f.publicProfileUrl ?? null,
      profile_availability: f.profileAvailability,
      education_summary: f.educationSummary,
      prior_companies: f.priorCompanies,
      background_summary: f.backgroundSummary,
      domain_focus: f.domainFocus,
      public_email: f.publicEmail ?? null,
      email_availability: f.emailAvailability,
      email_verification_status: f.emailVerificationStatus,
      email_discovery_method: f.emailDiscoveryMethod,
      email_source_url: f.emailSourceUrl ?? null,
      source_urls: f.sourceUrls,
      data_last_checked: f.dataLastChecked,
      data_confidence: f.dataConfidence,
      verification_status: f.verificationStatus,
      is_custom: true,
      is_demo_data: f.isDemoData,
    })),
    { onConflict: "id" }
  );
  if (fErr) {
    console.error("Failed importing founders:", fErr.message);
    process.exit(1);
  }

  console.log(
    `Imported ${parsed.data.startups.length} startups and ${parsed.data.founders.length} founders into Supabase.`
  );
}

const isDirectEntry =
  process.argv[1]?.endsWith("import-dataset.ts") ?? false;
if (isDirectEntry) {
  void runCli();
}
