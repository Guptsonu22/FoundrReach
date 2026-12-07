import { beforeEach, describe, expect, it, vi } from "vitest";
import { SAMPLE_DEMO_PROFILE, SEED_FOUNDERS, SEED_STARTUPS } from "@/data";
import {
  embedTextsBatch,
  getEmbeddingEngineStatus,
  resetEmbeddingEngineState,
  type FeatureExtractionPipeline,
} from "@/lib/ai/embeddings";
import {
  getCompatibilityCategory,
  normalizeWeights,
  rankFoundersForProfile,
} from "@/lib/scoring/matcher";
import { computeTfidfSimilarities, cosineSimilarityVectors } from "@/lib/scoring/tfidf";
import type { FounderRecord, StartupRecord, UserProfile } from "@/types";

beforeEach(() => {
  resetEmbeddingEngineState();
});

describe("AI Matching Engine (Phase 5)", () => {
  it("computes exact cosine similarity and clamps invalid/empty vectors honestly", () => {
    expect(cosineSimilarityVectors([1, 0], [1, 0])).toBeCloseTo(1, 6);
    expect(cosineSimilarityVectors([1, 0], [0, 1])).toBeCloseTo(0, 6);
    expect(cosineSimilarityVectors([3, 4], [4, 3])).toBeCloseTo(0.96, 6);
    expect(cosineSimilarityVectors([], [])).toBe(0);
    expect(cosineSimilarityVectors([1, 0], [1])).toBe(0);

    const sims = computeTfidfSimilarities("TypeScript Next.js PostgreSQL", [
      "Building developer dashboards with TypeScript Next.js PostgreSQL",
      "Autonomous space propulsion orbital telemetry hardware",
    ]);
    expect(sims[0]).toBeGreaterThan(sims[1]);
    expect(sims[1]).toBe(0);
  });

  it("normalizes arbitrary matching weights to sum to 1 and assigns compatibility categories", () => {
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

    expect(getCompatibilityCategory(85)).toBe("Strong Match");
    expect(getCompatibilityCategory(60)).toBe("Good Fit");
    expect(getCompatibilityCategory(35)).toBe("Moderate Fit");
    expect(getCompatibilityCategory(15)).toBe("Low Compatibility");
  });

  it("scores manually verifiable sample cases accurately without inflating similarities", async () => {
    const startupFullMatch: StartupRecord = {
      id: "st_sample_exact",
      slug: "sample-exact",
      name: "ExactAI Labs",
      officialWebsite: "https://exact.example.in",
      industry: "FinTech",
      subSector: "Payments APIs",
      headquarters: "Bengaluru, Karnataka",
      indiaHub: "Bengaluru",
      description: "Payments API infrastructure in Go and TypeScript.",
      stage: "Seed",
      fundingSummary: "Seed stage.",
      technologies: ["Go", "TypeScript", "Python"],
      hiringRelevance: "Looking for Founding Engineer to build backend APIs.",
      careersUrl: null,
      publicContactEmail: null,
      sourceUrls: ["https://exact.example.in"],
      dataLastChecked: "2026-12-06",
      dataConfidence: "high",
      verificationStatus: "Verified Public Source",
      isSampleSeed: false,
      isDemoData: false,
    };

    const startupHalfCosine: StartupRecord = {
      ...startupFullMatch,
      id: "st_sample_half",
      slug: "sample-half",
      name: "Biotech Hardware",
      industry: "Robotics",
      subSector: "Hardware Labs",
      headquarters: "Pune, Maharashtra",
      indiaHub: "Pune",
      description: "MongoDB and Django sensor firmware telemetry.",
      stage: "Series D",
      technologies: ["MongoDB", "Django", "Embedded C"],
      hiringRelevance: "Hardware mechanical manufacturing lead.",
    };

    const founderExact: FounderRecord = {
      id: "fnd_sample_exact",
      startupId: startupFullMatch.id,
      fullName: "Asha Rao",
      firstName: "Asha",
      role: "Co-Founder & CTO",
      publicProfileUrl: null,
      profileAvailability: "Unavailable",
      educationSummary: "B.Tech, IIT Madras",
      priorCompanies: [],
      backgroundSummary: "Built payments APIs in Go and TypeScript.",
      domainFocus: ["FinTech", "Payments APIs"],
      publicEmail: null,
      emailAvailability: "Unavailable",
      emailVerificationStatus: "Unknown",
      emailDiscoveryMethod: "Unavailable",
      sourceUrls: ["https://exact.example.in"],
      dataLastChecked: "2026-12-06",
      dataConfidence: "high",
      verificationStatus: "Verified Public Source",
      isDemoData: false,
    };

    const founderHalf: FounderRecord = {
      ...founderExact,
      id: "fnd_sample_half",
      startupId: startupHalfCosine.id,
      fullName: "Rajesh Nair",
      firstName: "Rajesh",
      educationSummary: null,
      backgroundSummary: "Mechanical robotics founder.",
      domainFocus: ["Hardware"],
    };

    const sampleUser: UserProfile = {
      ...SAMPLE_DEMO_PROFILE,
      fullName: "Dev Candidate",
      headline: "Go TypeScript Payments",
      university: "IIT Madras",
      skills: ["Go", "TypeScript", "Python"],
      technologies: [],
      interests: ["FinTech"],
      careerGoals: "Build FinTech Payments APIs",
      preferredLocations: ["Bengaluru"],
      preferredStages: ["Seed"],
      preferredRoles: ["Founding Engineer"],
      experience: [],
      projects: [],
    };

    // Deterministic unit vectors so semantic cosine is manually verifiable:
    // User vec = [1, 0]
    // ExactAI vec = [1, 0] -> cosine 1.0 (100%)
    // Biotech vec = [0.5, Math.sqrt(0.75)] -> cosine 0.5 (50%)
    const mockExtractor: FeatureExtractionPipeline = vi.fn(async (texts) => {
      const list = Array.isArray(texts) ? texts : [texts];
      const vecs = list.map((txt) => {
        if (txt.includes("Dev Candidate") || txt.includes("Go TypeScript Payments")) {
          return [1, 0];
        }
        if (txt.includes("ExactAI Labs")) {
          return [1, 0];
        }
        return [0.5, Math.sqrt(0.75)];
      });
      return {
        data: new Float32Array(vecs.flat()),
        dims: [list.length, 2],
      };
    });

    const { matches, engineUsed } = await rankFoundersForProfile(
      sampleUser,
      [founderExact, founderHalf],
      [startupFullMatch, startupHalfCosine],
      { enableLocalEmbeddings: true, customExtractor: mockExtractor }
    );

    expect(engineUsed).toBe("all-MiniLM-L6-v2");

    const exact = matches.find((m) => m.founder.id === "fnd_sample_exact")!;
    // Semantic=100, Skills=100, Industry=100, LocationCareer=100 -> Overall = 100
    expect(exact.score.semantic).toBe(100);
    expect(exact.score.skills).toBe(100);
    expect(exact.score.industryInterest).toBe(100);
    expect(exact.score.locationCareer).toBe(100);
    expect(exact.score.overall).toBe(100);
    expect(exact.score.compatibilityCategory).toBe("Strong Match");
    expect(exact.explanation.overlappingSkills).toEqual(["Go", "TypeScript", "Python"]);
    expect(exact.explanation.overlappingInterests).toContain("FinTech");

    const half = matches.find((m) => m.founder.id === "fnd_sample_half")!;
    // "Go" must NOT falsely substring-match "MongoDB" or "Django"!
    expect(half.explanation.overlappingSkills).toEqual([]);
    expect(half.score.skills).toBe(0);
    expect(half.score.semantic).toBe(50);
    expect(half.score.industryInterest).toBe(0);
    expect(half.score.locationCareer).toBe(0);
    // 50 * 0.50 = 25 exact overall without artificial inflation
    expect(half.score.overall).toBe(25);
    expect(half.score.compatibilityCategory).toBe("Moderate Fit");

    // Re-ranking with pure Location weight preserves accuracy
    const reweighted = await rankFoundersForProfile(
      sampleUser,
      [founderExact, founderHalf],
      [startupFullMatch, startupHalfCosine],
      {
        weights: { semantic: 0, skills: 0, industryInterest: 0, locationCareer: 1 },
        customExtractor: mockExtractor,
      }
    );
    expect(reweighted.matches[0].founder.id).toBe("fnd_sample_exact");
    expect(reweighted.matches[1].score.overall).toBe(0);
  });

  it("caches embeddings across repeated invocations and falls back to TF-IDF when model loading fails", async () => {
    const extractorSpy: FeatureExtractionPipeline = vi.fn(async (texts) => {
      const list = Array.isArray(texts) ? texts : [texts];
      const flat = list.flatMap(() => [0.6, 0.8]);
      return {
        data: new Float32Array(flat),
        dims: [list.length, 2],
      };
    });

    const first = await embedTextsBatch(["doc alpha", "doc beta", "doc gamma"], {
      extractor: extractorSpy,
    });
    expect(first?.length).toBe(3);
    expect(extractorSpy).toHaveBeenCalledTimes(1);
    expect(getEmbeddingEngineStatus().cachedVectors).toBe(3);

    // Second call with two cached docs and one new doc embeds only "doc delta"
    await embedTextsBatch(["doc alpha", "doc delta", "doc gamma"], {
      extractor: extractorSpy,
    });
    expect(extractorSpy).toHaveBeenCalledTimes(2);
    const secondCallArg = (extractorSpy as unknown as ReturnType<typeof vi.fn>).mock.calls[1][0];
    expect(secondCallArg).toBe("doc delta");
    expect(getEmbeddingEngineStatus().cacheHits).toBe(2);

    // Failure fallback test
    resetEmbeddingEngineState();
    const failingExtractor: FeatureExtractionPipeline = vi.fn(async () => {
      throw new Error("Offline: ONNX weights unavailable");
    });

    const { matches, engineUsed } = await rankFoundersForProfile(
      SAMPLE_DEMO_PROFILE,
      SEED_FOUNDERS.slice(0, 6),
      SEED_STARTUPS,
      { enableLocalEmbeddings: true, customExtractor: failingExtractor }
    );
    expect(engineUsed).toBe("tfidf-cosine-fallback");
    expect(matches.length).toBe(6);
    expect(getEmbeddingEngineStatus().failed).toBe(true);
  });

  it("ranks overlapping AI / TypeScript startups above unrelated hardware startups on real dataset", async () => {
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
      expect(m.score.compatibilityCategory).toBe("Low Compatibility");
      expect(m.explanation.whyRelevant).toContain("sparse");
    }
  });

  it("avoids generic single-token false Role alignment when scoring unrelated functional roles", async () => {
    const founder = SEED_FOUNDERS[0];
    const startup = {
      ...SEED_STARTUPS[0],
      id: founder.startupId,
      description: "Developer infrastructure product platform for APIs.",
      hiringRelevance: "Systems engineers building core backend SDKs.",
    };
    const pmUser: UserProfile = {
      ...SAMPLE_DEMO_PROFILE,
      preferredRoles: ["Product Manager"],
    };

    const { matches } = await rankFoundersForProfile(pmUser, [founder], [startup], {
      enableLocalEmbeddings: false,
    });
    expect(matches[0].explanation.matchedCharacteristics).not.toContain(
      "Role alignment: Product Manager"
    );
  });
});
