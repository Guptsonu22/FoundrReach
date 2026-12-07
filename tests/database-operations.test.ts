// @vitest-environment node
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DEMO_SEED_FOUNDERS,
  DEMO_SEED_STARTUPS,
  SEED_FOUNDERS,
  SEED_STARTUPS,
} from "@/data";
import { resetServerDemoStore } from "@/lib/database/demo-store";
import {
  createCustomStartupAndFounder,
  deleteDraftRecord,
  deleteOutreachRecord,
  getDirectoryData,
  getDraftsList,
  getOutreachList,
  getSavedMatches,
  getUserProfileRecord,
  getUserSettingsRecord,
  saveComputedMatches,
  saveDraftRecord,
  saveEmailResearchOverride,
  saveUserProfileRecord,
  saveUserSettingsRecord,
  upsertOutreachRecord,
} from "@/lib/database/repository";
import { isSupabaseConfigured } from "@/lib/database/supabase-client";
import { rankFoundersForProfile } from "@/lib/scoring/matcher";
import { validateImportPayload } from "@/scripts/import-dataset";

beforeEach(() => {
  resetServerDemoStore();
});

afterAll(() => {
  resetServerDemoStore();
});

describe("Database Architecture, Dataset Integrity & Demo Fallback Operations", () => {
  it("runs cleanly in zero-credentials Demo Mode when Supabase env vars are absent", () => {
    expect(isSupabaseConfigured()).toBe(false);
  });

  it("keeps researched Indian startups strictly separate from labeled demo seed dataset", () => {
    expect(SEED_STARTUPS.length).toBeGreaterThanOrEqual(20);
    expect(SEED_STARTUPS.length).toBeLessThanOrEqual(30);

    for (const s of SEED_STARTUPS) {
      expect(s.isDemoData).toBe(false);
      expect(s.sourceUrls.length).toBeGreaterThan(0);
      expect(s.officialWebsite.startsWith("https://")).toBe(true);
      expect(s.verificationStatus).toBeDefined();
    }

    for (const f of SEED_FOUNDERS) {
      expect(f.isDemoData).toBe(false);
      expect(f.sourceUrls.length).toBeGreaterThan(0);
      if (f.emailAvailability === "Unavailable") {
        expect(f.publicEmail).toBeNull();
      }
      if (f.profileAvailability === "Unavailable") {
        expect(f.publicProfileUrl).toBeNull();
      }
    }

    for (const ds of DEMO_SEED_STARTUPS) {
      expect(ds.isDemoData).toBe(true);
      expect(ds.verificationStatus).toBe("Demo Sample");
    }
    for (const df of DEMO_SEED_FOUNDERS) {
      expect(df.isDemoData).toBe(true);
      expect(df.publicEmail).toBeNull();
    }
  });

  it("performs full CRUD on profiles, settings, matches, saved_founders, outreach_events, and email_drafts", async () => {
    // 1. profiles CRUD
    const { profile: initialProfile, mode } = await getUserProfileRecord();
    expect(mode).toBe("demo");
    expect(initialProfile.fullName).toBeTruthy();

    const { profile: updatedProfile } = await saveUserProfileRecord({
      fullName: "Neha Verma",
      email: "neha@example.com",
      skills: ["TypeScript", "Next.js", "PostgreSQL"],
    });
    expect(updatedProfile.fullName).toBe("Neha Verma");
    expect((await getUserProfileRecord()).profile.email).toBe("neha@example.com");

    // 2. user_settings CRUD
    const nextSettings = await saveUserSettingsRecord({
      defaultEmailTone: "Direct",
      preferredWordTarget: 120,
    });
    expect(nextSettings.defaultEmailTone).toBe("Direct");
    expect((await getUserSettingsRecord()).preferredWordTarget).toBe(120);

    // 3. startups & founders custom creation + null unknown fields
    await createCustomStartupAndFounder({
      startup: {
        id: "st_custom_test_1",
        slug: "custom-test-co",
        name: "Custom Test Co",
        officialWebsite: "https://customtest.in",
        industry: "Developer Tools",
        subSector: "APIs",
        headquarters: "Bengaluru, Karnataka",
        indiaHub: "Bengaluru",
        description: "Developer workflow startup sourced for unit test.",
        stage: "Seed",
        fundingSummary: "Bootstrapped",
        technologies: ["TypeScript", "PostgreSQL"],
        hiringRelevance: "Full-stack roles",
        careersUrl: null,
        publicContactEmail: null,
        sourceUrls: ["https://customtest.in"],
        dataLastChecked: "2026-12-06",
        dataConfidence: "medium",
        verificationStatus: "Partially Verified",
        isSampleSeed: false,
        isDemoData: false,
      },
      founder: {
        id: "fnd_custom_test_1",
        startupId: "st_custom_test_1",
        fullName: "Kiran Rao",
        firstName: "Kiran",
        role: "Co-Founder",
        publicProfileUrl: null,
        profileAvailability: "Unavailable",
        educationSummary: null,
        priorCompanies: [],
        backgroundSummary: "Co-founder at Custom Test Co.",
        domainFocus: ["Developer Tools"],
        publicEmail: null,
        emailAvailability: "Unavailable",
        emailVerificationStatus: "Unknown",
        emailDiscoveryMethod: "Unavailable",
        sourceUrls: ["https://customtest.in"],
        dataLastChecked: "2026-12-06",
        dataConfidence: "medium",
        verificationStatus: "Partially Verified",
        isCustom: true,
        isDemoData: false,
      },
    });

    const dir = await getDirectoryData();
    const addedFounder = dir.founders.find((f) => f.id === "fnd_custom_test_1");
    expect(addedFounder).toBeDefined();
    expect(addedFounder?.educationSummary).toBeNull();
    expect(addedFounder?.publicProfileUrl).toBeNull();

    // 4. Email research override
    await saveEmailResearchOverride({
      founderId: "fnd_custom_test_1",
      email: "hello@customtest.in",
      sourceUrl: "https://customtest.in/contact",
      discoveryMethod: "Official Website",
      verificationStatus: "Syntax Valid",
      mxRecordsSummary: null,
      updatedAt: new Date().toISOString(),
    });
    const refreshedDir = await getDirectoryData();
    expect(
      refreshedDir.founders.find((f) => f.id === "fnd_custom_test_1")?.publicEmail
    ).toBe("hello@customtest.in");

    // 5. matches persistence
    const { matches } = await rankFoundersForProfile(
      updatedProfile,
      refreshedDir.founders.slice(0, 5),
      refreshedDir.startups,
      { enableLocalEmbeddings: false }
    );
    await saveComputedMatches(matches);
    const savedMatches = await getSavedMatches();
    expect(savedMatches.length).toBe(5);

    // 6. email_drafts CRUD
    await saveDraftRecord({
      id: "draft_db_test_1",
      founderId: "fnd_custom_test_1",
      startupId: "st_custom_test_1",
      tone: "Direct",
      subject: "Full-stack inquiry",
      body: "Hi Kiran, reaching out regarding Developer Tools engineering.",
      wordCount: 9,
      factsUsed: [],
      warnings: [],
      isFallback: false,
      status: "Draft",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    expect((await getDraftsList()).some((d) => d.id === "draft_db_test_1")).toBe(
      true
    );
    await deleteDraftRecord("draft_db_test_1");
    expect((await getDraftsList()).some((d) => d.id === "draft_db_test_1")).toBe(
      false
    );

    // 7. saved_founders & outreach_events lifecycle
    const createdOutreach = await upsertOutreachRecord({
      founderId: "fnd_custom_test_1",
      startupId: "st_custom_test_1",
      status: "Saved",
      notes: "Initial save",
    });
    expect(createdOutreach.timeline.length).toBe(1);
    const updatedOutreach = await upsertOutreachRecord({
      founderId: "fnd_custom_test_1",
      startupId: "st_custom_test_1",
      status: "Follow-up planned",
      notes: "Follow up next week",
    });
    expect(updatedOutreach.timeline.length).toBe(2);
    await deleteOutreachRecord("fnd_custom_test_1");
    expect((await getOutreachList()).length).toBe(0);
  });

  it("validates database import payloads strictly and rejects invalid sources", () => {
    const valid = validateImportPayload({
      startups: [
        {
          id: "st_imp_1",
          slug: "imp-1",
          name: "Import Test AI",
          officialWebsite: "https://importtest.ai",
          industry: "Artificial Intelligence",
          headquarters: "Bengaluru, Karnataka",
          description: "Verified startup payload for import check.",
          stage: "Seed",
          sourceUrls: ["https://importtest.ai"],
          dataLastChecked: "2026-12-06",
          dataConfidence: "high",
        },
      ],
      founders: [
        {
          id: "fnd_imp_1",
          startupId: "st_imp_1",
          fullName: "Asha Nair",
          firstName: "Asha",
          role: "Co-Founder",
          publicProfileUrl: null,
          educationSummary: null,
          sourceUrls: ["https://importtest.ai"],
          dataLastChecked: "2026-12-06",
          dataConfidence: "high",
        },
      ],
    });
    expect(valid.success).toBe(true);

    const invalid = validateImportPayload({
      startups: [
        {
          id: "st_bad",
          slug: "bad",
          name: "Bad",
          officialWebsite: "not-a-url",
          industry: "AI",
          headquarters: "Bengaluru",
          description: "Short desc",
          stage: "Seed",
          sourceUrls: [],
          dataLastChecked: "2026-12-06",
          dataConfidence: "high",
        },
      ],
      founders: [],
    });
    expect(invalid.success).toBe(false);
  });

  it("throws explicit errors instead of falling back silently when live Supabase queries fail", async () => {
    vi.resetModules();
    vi.doMock("@/lib/auth/session", () => ({
      getServerAuthUser: async () => ({
        id: "user_live_1",
        email: "live@example.com",
        name: "Live User",
        mode: "supabase",
        createdAt: "2026-12-06T00:00:00.000Z",
      }),
      safeGetCookies: async () => ({}),
    }));
    vi.doMock("@/lib/database/supabase-client", () => ({
      isSupabaseConfigured: () => true,
      createServerSupabaseClient: async () => ({
        from: () => {
          const chain = {
            select: () => chain,
            eq: () => chain,
            order: async () => ({ data: null, error: { message: "RLS query failure" } }),
            maybeSingle: async () => ({ data: null, error: { message: "Profile RLS failure" } }),
            then: (resolve: (val: { data: null; error: { message: string } }) => void) =>
              resolve({ data: null, error: { message: "Table read failed" } }),
          };
          return chain;
        },
      }),
    }));

    const repo = await import("@/lib/database/repository");
    await expect(repo.getDirectoryData()).rejects.toThrow("Failed to load startups");
    await expect(repo.getUserProfileRecord()).rejects.toThrow("Failed to load profile");
    await expect(repo.getDraftsList()).rejects.toThrow("Failed to load email drafts");
    await expect(repo.getOutboxList()).rejects.toThrow("Failed to load test outbox");
    await expect(repo.getOutreachList()).rejects.toThrow("Failed to load saved founders");

    vi.doUnmock("@/lib/auth/session");
    vi.doUnmock("@/lib/database/supabase-client");
    vi.resetModules();
  });
});
