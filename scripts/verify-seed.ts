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
    `Expected 20-35 seed startups, found ${SEED_STARTUPS.length}`
  );

  const startupIds = new Set<string>();
  for (const s of SEED_STARTUPS) {
    assert(!startupIds.has(s.id), `Duplicate startup id: ${s.id}`);
    startupIds.add(s.id);
    assert(s.officialWebsite.startsWith("https://"), `Invalid website on ${s.name}`);
    assert(s.sourceUrls.length > 0, `Missing source URLs on ${s.name}`);
    assert(Boolean(s.dataLastChecked), `Missing dataLastChecked on ${s.name}`);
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
  }

  console.log(
    `Verified ${SEED_STARTUPS.length} startups and ${SEED_FOUNDERS.length} founders with valid provenance.`
  );
}

main();
