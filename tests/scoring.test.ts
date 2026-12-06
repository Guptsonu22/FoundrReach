import { describe, expect, it } from "vitest";
import { SAMPLE_DEMO_PROFILE, SEED_FOUNDERS, SEED_STARTUPS } from "@/data";
import { normalizeWeights, rankFoundersForProfile } from "@/lib/scoring/matcher";
import type { UserProfile } from "@/types";

describe("AI Matching Engine", () => {
  it("normalizes arbitrary matching weights to sum to 1", () => {
    const normalized = normalizeWeights({
      semantic: 2,
      skills: 1,
      industryInterest: 1,
      locationCareer: 0,
    });
    expect(normalized.semantic).toBeCloseTo(0.5);
    expect(normalized.skills).toBeCloseTo(0.25);
    expect(normalized.industryInterest).toBeCloseTo(0.25);
    expect(normalized.locationCareer).toBe(0);
  });

  it("ranks overlapping AI / TypeScript startups above unrelated hardware startups", async () => {
    const { matches, engineUsed } = await rankFoundersForProfile(
      SAMPLE_DEMO_PROFILE,
      SEED_FOUNDERS,
      SEED_STARTUPS,
      { enableLocalEmbeddings: false }
    );

    expect(engineUsed).toBe("tfidf-cosine-fallback");
    expect(matches.length).toBe(SEED_FOUNDERS.length);

    const composioMatch = matches.find((m) => m.founder.id === "fnd_soham_ganatra");
    const agnikulMatch = matches.find((m) => m.founder.id === "fnd_srinath_ravichandran");

    expect(composioMatch).toBeDefined();
    expect(agnikulMatch).toBeDefined();
    expect(composioMatch!.score.overall).toBeGreaterThan(agnikulMatch!.score.overall);
    expect(composioMatch!.explanation.overlappingSkills.length).toBeGreaterThan(0);
    expect(composioMatch!.explanation.matchedCharacteristics).toContain(
      "Shared alma mater: IIT Bombay"
    );
  });

  it("handles sparse empty profiles without fabricating similarity", async () => {
    const emptyProfile: UserProfile = {
      ...SAMPLE_DEMO_PROFILE,
      headline: "",
      university: "",
      skills: [],
      technologies: [],
      previousCompanies: [],
      experience: [],
      projects: [],
      preferredRoles: [],
      preferredLocations: [],
      preferredStages: [],
      interests: [],
      careerGoals: "",
    };

    const { matches } = await rankFoundersForProfile(
      emptyProfile,
      SEED_FOUNDERS.slice(0, 5),
      SEED_STARTUPS,
      { enableLocalEmbeddings: false }
    );

    for (const m of matches) {
      expect(m.score.overall).toBe(0);
      expect(m.explanation.whyRelevant).toContain("sparse");
    }
  });
});
