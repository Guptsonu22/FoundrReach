import { DEMO_SEED_FOUNDERS, DEMO_SEED_STARTUPS } from "../data/demo-seed.ts";
import { SEED_FOUNDERS } from "../data/founders.ts";
import { SEED_STARTUPS } from "../data/startups.ts";

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Seed verification failed: ${message}`);
  }
}

function main() {
  assert(
    SEED_STARTUPS.length >= 20 && SEED_STARTUPS.length <= 35,
    `Expected 20-35 researched startups, found ${SEED_STARTUPS.length}`
  );

  const startupIds = new Set<string>();
  for (const s of SEED_STARTUPS) {
    assert(!startupIds.has(s.id), `Duplicate startup id: ${s.id}`);
    startupIds.add(s.id);
    assert(s.officialWebsite.startsWith("https://"), `Invalid website on ${s.name}`);
    assert(s.sourceUrls.length > 0, `Missing source URLs on ${s.name}`);
    assert(Boolean(s.dataLastChecked), `Missing dataLastChecked on ${s.name}`);
    assert(Boolean(s.verificationStatus), `Missing verificationStatus on ${s.name}`);
    assert(s.isDemoData === false, `Researched startup ${s.name} must not have isDemoData=true`);
  }

  const founderIds = new Set<string>();
  for (const f of SEED_FOUNDERS) {
    assert(!founderIds.has(f.id), `Duplicate founder id: ${f.id}`);
    founderIds.add(f.id);
    assert(
      startupIds.has(f.startupId),
      `Founder ${f.fullName} references unknown startupId ${f.startupId}`
    );
    assert(f.sourceUrls.length > 0, `Missing source URLs on ${f.fullName}`);
    assert(Boolean(f.verificationStatus), `Missing verificationStatus on ${f.fullName}`);
    assert(f.isDemoData === false, `Researched founder ${f.fullName} must not have isDemoData=true`);
    if (f.emailAvailability === "Unavailable") {
      assert(f.publicEmail === null, `Unavailable email must be null on ${f.fullName}`);
    }
  }

  // Validate separate Demo Seed Dataset labeling
  const demoStartupIds = new Set<string>();
  for (const ds of DEMO_SEED_STARTUPS) {
    assert(ds.isDemoData === true, `Demo startup ${ds.name} must set isDemoData=true`);
    assert(ds.verificationStatus === "Demo Sample", `Demo startup ${ds.name} must be labeled Demo Sample`);
    demoStartupIds.add(ds.id);
  }
  for (const df of DEMO_SEED_FOUNDERS) {
    assert(df.isDemoData === true, `Demo founder ${df.fullName} must set isDemoData=true`);
    assert(demoStartupIds.has(df.startupId), `Demo founder ${df.fullName} unknown startupId`);
    assert(df.publicEmail === null, `Demo founder ${df.fullName} must not fabricate email`);
  }

  console.log(
    `Verified ${SEED_STARTUPS.length} startups & ${SEED_FOUNDERS.length} founders (real dataset) + ${DEMO_SEED_STARTUPS.length} demo startups & ${DEMO_SEED_FOUNDERS.length} demo founders.`
  );
}

main();
