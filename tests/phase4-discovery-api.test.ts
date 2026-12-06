// @vitest-environment node
import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  DELETE as deleteStartups,
  GET as getStartups,
  PATCH as patchStartups,
  POST as postStartups,
} from "@/app/api/startups/route";
import {
  DELETE as deleteOutreach,
  GET as getOutreach,
  POST as postOutreach,
} from "@/app/api/outreach/route";
import { resetServerDemoStore } from "@/lib/database/demo-store";

const ORIG_APP_MODE = process.env.NEXT_PUBLIC_APP_MODE;
const ORIG_SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ORIG_SB_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

function restoreEnv() {
  if (ORIG_APP_MODE === undefined) delete process.env.NEXT_PUBLIC_APP_MODE;
  else process.env.NEXT_PUBLIC_APP_MODE = ORIG_APP_MODE;

  if (ORIG_SB_URL === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  else process.env.NEXT_PUBLIC_SUPABASE_URL = ORIG_SB_URL;

  if (ORIG_SB_KEY === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  else process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = ORIG_SB_KEY;
}

describe("Phase 4: Startup/Founder Discovery Filters, Provenance & CRUD API", () => {
  beforeEach(() => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    resetServerDemoStore();
  });

  afterEach(() => {
    restoreEnv();
  });

  afterAll(() => {
    restoreEnv();
    resetServerDemoStore();
  });

  it("filters startups and matching founders across q, industry, location, stage, and tech", async () => {
    const byQuery = await getStartups(
      new Request("http://localhost:3000/api/startups?q=BrowserStack")
    );
    expect(byQuery.status).toBe(200);
    const byQueryJson = await byQuery.json();
    expect(byQueryJson.startups.map((s: { name: string }) => s.name)).toEqual([
      "BrowserStack",
    ]);
    expect(byQueryJson.founders.length).toBeGreaterThanOrEqual(1);

    const byIndustryLocStageTech = await getStartups(
      new Request(
        "http://localhost:3000/api/startups?industry=Developer%20Tools&location=Bengaluru&stage=Series%20C&tech=Haskell"
      )
    );
    expect(byIndustryLocStageTech.status).toBe(200);
    const comboJson = await byIndustryLocStageTech.json();
    expect(comboJson.startups.map((s: { name: string }) => s.name)).toEqual([
      "Hasura",
    ]);
    expect(
      comboJson.founders.every(
        (f: { sourceUrls: string[]; dataLastChecked: string }) =>
          f.sourceUrls.length > 0 && Boolean(f.dataLastChecked)
      )
    ).toBe(true);

    const emptyRes = await getStartups(
      new Request(
        "http://localhost:3000/api/startups?industry=FinTech&location=Mumbai&tech=Rust"
      )
    );
    expect(emptyRes.status).toBe(200);
    const emptyJson = await emptyRes.json();
    expect(emptyJson.startups).toEqual([]);
    expect(emptyJson.founders).toEqual([]);
  });

  it("creates and deletes custom startups while enforcing provenance and protecting seed startups", async () => {
    const invalidCreate = await postStartups(
      new Request("http://localhost:3000/api/startups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startupName: "Missing Source Labs",
          officialWebsite: "not-a-url",
          industry: "AI",
          headquarters: "Bengaluru",
          description: "Short",
          stage: "Seed",
          sourceUrl: "",
          founderName: "Aditi",
        }),
      })
    );
    expect(invalidCreate.status).toBe(400);

    const validCreate = await postStartups(
      new Request("http://localhost:3000/api/startups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startupName: "Kaveri Compute",
          officialWebsite: "https://kaveri.example.in",
          industry: "Developer Tools",
          subSector: "Cloud Sandboxes",
          headquarters: "Chennai, Tamil Nadu",
          description:
            "Fast microVM developer sandboxes tailored for CI workloads and agent verification.",
          stage: "Seed",
          technologies: ["Rust", "TypeScript"],
          hiringRelevance: "Strong fit for systems and TypeScript engineers.",
          sourceUrl: "https://kaveri.example.in/about",
          founderName: "Karthik Subramanian",
          founderRole: "Co-Founder & CTO",
          founderBackground: "",
          founderProfileUrl: "https://kaveri.example.in/team",
        }),
      })
    );
    expect(validCreate.status).toBe(201);
    const createdJson = await validCreate.json();
    expect(createdJson.startup.name).toBe("Kaveri Compute");
    expect(createdJson.startup.isSampleSeed).toBe(false);
    expect(createdJson.startup.sourceUrls).toContain(
      "https://kaveri.example.in/about"
    );
    // Must not invent founder bio when omitted
    expect(createdJson.founder.backgroundSummary).toBe("");
    expect(createdJson.founder.publicProfileUrl).toBe(
      "https://kaveri.example.in/team"
    );
    expect(createdJson.founder.sourceUrls).toContain(
      "https://kaveri.example.in/about"
    );

    const lookupRes = await getStartups(
      new Request("http://localhost:3000/api/startups?tech=Rust&location=Chennai")
    );
    const lookupJson = await lookupRes.json();
    expect(lookupJson.startups.map((s: { name: string }) => s.name)).toContain(
      "Kaveri Compute"
    );

    // Seed startups cannot be updated or deleted
    const seedPatch = await patchStartups(
      new Request("http://localhost:3000/api/startups", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: "st_sarvam_ai", stage: "Series C" }),
      })
    );
    expect(seedPatch.status).toBe(403);

    // Update custom startup & primary founder via PATCH
    const customPatch = await patchStartups(
      new Request("http://localhost:3000/api/startups", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: createdJson.startup.id,
          stage: "Series A",
          technologies: ["Rust", "TypeScript", "Wasm"],
          description:
            "Updated microVM developer sandboxes for fast agent and CI verification workflows.",
        }),
      })
    );
    expect(customPatch.status).toBe(200);
    const patchedJson = await customPatch.json();
    expect(patchedJson.startup.stage).toBe("Series A");
    expect(patchedJson.startup.technologies).toContain("Wasm");
    // Unedited empty bio stays blank rather than synthesized
    expect(patchedJson.founder.backgroundSummary).toBe("");

    // Seed startups cannot be deleted
    const seedDelete = await deleteStartups(
      new Request("http://localhost:3000/api/startups?id=st_sarvam_ai", {
        method: "DELETE",
      })
    );
    expect(seedDelete.status).toBe(403);

    // Custom startup can be deleted cleanly
    const missingIdDelete = await deleteStartups(
      new Request("http://localhost:3000/api/startups", { method: "DELETE" })
    );
    expect(missingIdDelete.status).toBe(400);

    const customDelete = await deleteStartups(
      new Request(
        `http://localhost:3000/api/startups?id=${createdJson.startup.id}`,
        { method: "DELETE" }
      )
    );
    expect(customDelete.status).toBe(200);

    const afterDeleteRes = await getStartups(
      new Request("http://localhost:3000/api/startups?q=Kaveri%20Compute")
    );
    const afterDeleteJson = await afterDeleteRes.json();
    expect(afterDeleteJson.startups).toEqual([]);

    // Enforces 401 on PATCH and DELETE when Supabase live mode is configured
    delete process.env.NEXT_PUBLIC_APP_MODE;
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "test-anon-key";
    const livePatch = await patchStartups(
      new Request("http://localhost:3000/api/startups", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: createdJson.startup.id, stage: "Series A" }),
      })
    );
    expect(livePatch.status).toBe(401);

    const liveDelete = await deleteStartups(
      new Request(
        `http://localhost:3000/api/startups?id=${createdJson.startup.id}`,
        { method: "DELETE" }
      )
    );
    expect(liveDelete.status).toBe(401);
  });

  it("bookmarks and unbookmarks founders via /api/outreach CRUD", async () => {
    const saveRes = await postOutreach(
      new Request("http://localhost:3000/api/outreach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          founderId: "fnd_soham_ganatra",
          startupId: "st_composio",
          status: "Saved",
        }),
      })
    );
    expect(saveRes.status).toBe(200);

    const listRes = await getOutreach();
    const listJson = await listRes.json();
    expect(listJson.records.some((r: { founderId: string }) => r.founderId === "fnd_soham_ganatra")).toBe(true);

    const unsaveRes = await deleteOutreach(
      new Request("http://localhost:3000/api/outreach?founderId=fnd_soham_ganatra", {
        method: "DELETE",
      })
    );
    expect(unsaveRes.status).toBe(200);

    const afterUnsaveJson = await (await getOutreach()).json();
    expect(afterUnsaveJson.records).toEqual([]);
  });
});
