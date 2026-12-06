import { describe, expect, it } from "vitest";
import { SAMPLE_DEMO_PROFILE, SEED_FOUNDERS, SEED_STARTUPS } from "@/data";
import { generateGroundedColdEmail } from "@/lib/ai/email-generator";
import type { UserProfile } from "@/types";

describe("Grounded Cold Email Generator", () => {
  const founder = SEED_FOUNDERS.find((f) => f.id === "fnd_soham_ganatra")!;
  const startup = SEED_STARTUPS.find((s) => s.id === founder.startupId)!;

  it("generates concise grounded emails in Professional, Friendly, and Direct tones", () => {
    for (const tone of ["Professional", "Friendly", "Direct"] as const) {
      const result = generateGroundedColdEmail({
        profile: SAMPLE_DEMO_PROFILE,
        founder,
        startup,
        tone,
      });

      expect(result.isFallback).toBe(false);
      expect(result.subject).toContain(startup.name);
      expect(result.body).toContain(`Hi ${founder.firstName},`);
      expect(result.wordCount).toBeGreaterThanOrEqual(65);
      expect(result.wordCount).toBeLessThanOrEqual(165);
      expect(result.factsUsed.length).toBeGreaterThanOrEqual(3);
    }
  });

  it("generates an honest fallback email with warnings when user background is missing", () => {
    const sparseProfile: UserProfile = {
      ...SAMPLE_DEMO_PROFILE,
      university: "",
      skills: [],
      technologies: [],
      previousCompanies: [],
      projects: [],
      interests: [],
      careerGoals: "",
    };

    const result = generateGroundedColdEmail({
      profile: sparseProfile,
      founder,
      startup,
      tone: "Professional",
    });

    expect(result.isFallback).toBe(true);
    expect(result.warnings.length).toBeGreaterThan(0);
    expect(result.body).toContain("[Please add 1-2 sentences");
  });
});
