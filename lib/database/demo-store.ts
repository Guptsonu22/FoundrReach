import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  DEFAULT_APP_SETTINGS,
  DEMO_USER_ID,
  SAMPLE_DEMO_PROFILE,
  SEED_FOUNDERS,
  SEED_STARTUPS,
} from "@/data";
import type {
  AppSettings,
  EmailDraft,
  EmailResearchOverride,
  FounderMatchResult,
  FounderRecord,
  OutreachRecord,
  StartupRecord,
  TestEmailOutboxItem,
  UserProfile,
} from "@/types";

export interface DemoStoreState {
  profile: UserProfile;
  settings: AppSettings;
  customStartups: StartupRecord[];
  customFounders: FounderRecord[];
  emailResearch: Record<string, EmailResearchOverride>;
  matches: FounderMatchResult[];
  drafts: EmailDraft[];
  outbox: TestEmailOutboxItem[];
  outreach: OutreachRecord[];
}

const STORE_PATH = process.env.VITEST
  ? path.join(
      os.tmpdir(),
      `foundrreach-demo-store-${process.env.VITEST_POOL_ID ?? process.pid}.json`
    )
  : path.join(process.cwd(), ".foundrreach-demo-store.json");

const globalForDemo = globalThis as typeof globalThis & {
  __foundrreachDemoStore?: DemoStoreState;
};

function createDefaultState(): DemoStoreState {
  return {
    profile: { ...SAMPLE_DEMO_PROFILE },
    settings: { ...DEFAULT_APP_SETTINGS },
    customStartups: [],
    customFounders: [],
    emailResearch: {},
    matches: [],
    drafts: [],
    outbox: [],
    outreach: [],
  };
}

export function readDemoStore(): DemoStoreState {
  if (globalForDemo.__foundrreachDemoStore) {
    return globalForDemo.__foundrreachDemoStore;
  }

  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, "utf-8");
      const parsed = JSON.parse(raw) as Partial<DemoStoreState>;
      const merged: DemoStoreState = {
        ...createDefaultState(),
        ...parsed,
        profile: { ...SAMPLE_DEMO_PROFILE, ...(parsed.profile ?? {}), userId: DEMO_USER_ID },
        settings: { ...DEFAULT_APP_SETTINGS, ...(parsed.settings ?? {}) },
      };
      globalForDemo.__foundrreachDemoStore = merged;
      return merged;
    }
  } catch (err) {
    console.error("Failed to read demo store:", err);
    // Fallback to in-memory state if filesystem is unavailable (e.g. serverless)
  }

  const initial = createDefaultState();
  globalForDemo.__foundrreachDemoStore = initial;
  return initial;
}

export function writeDemoStore(nextState: DemoStoreState): DemoStoreState {
  globalForDemo.__foundrreachDemoStore = nextState;
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(nextState, null, 2), "utf-8");
  } catch (err) {
    console.error("Failed to write demo store:", err);
    // Read-only filesystem in serverless preview: keep in memory & browser localStorage
  }
  return nextState;
}

export function resetServerDemoStore(): DemoStoreState {
  const fresh = createDefaultState();
  globalForDemo.__foundrreachDemoStore = fresh;
  try {
    if (fs.existsSync(STORE_PATH)) {
      fs.unlinkSync(STORE_PATH);
    }
  } catch (err) {
    console.error("Failed to reset demo store:", err);
    // Ignore
  }
  return fresh;
}

export function getMergedStartupsAndFounders(store?: DemoStoreState): {
  startups: StartupRecord[];
  founders: FounderRecord[];
} {
  const active = store ?? readDemoStore();
  const startups = [...SEED_STARTUPS, ...active.customStartups];
  const founders = [...SEED_FOUNDERS, ...active.customFounders].map((f) => {
    const override = active.emailResearch[f.id];
    if (!override) return f;
    return {
      ...f,
      publicEmail: override.email,
      emailAvailability: "User Researched" as const,
      emailVerificationStatus: override.verificationStatus,
      emailDiscoveryMethod: override.discoveryMethod,
      emailSourceUrl: override.sourceUrl,
      mxRecordsSummary: override.mxRecordsSummary ?? f.mxRecordsSummary,
    };
  });
  return { startups, founders };
}
