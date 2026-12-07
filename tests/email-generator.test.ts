// @vitest-environment node
import dns from "node:dns/promises";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SAMPLE_DEMO_PROFILE, SEED_FOUNDERS, SEED_STARTUPS } from "@/data";
import { generateGroundedColdEmail } from "@/lib/ai/email-generator";
import {
  MX_DISCLAIMER,
  validateEmailSyntax,
  verifyEmailAddress,
} from "@/lib/email/verifier";
import type { UserProfile } from "@/types";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Grounded Cold Email Generator & Email Verifier (Phase 6)", () => {
  const founder = SEED_FOUNDERS.find((f) => f.id === "fnd_soham_ganatra")!;
  const startup = SEED_STARTUPS.find((s) => s.id === founder.startupId)!;

  it("generates concise grounded emails with all structural elements in Professional, Friendly, and Direct tones", () => {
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
      expect(result.body).toContain("Aarav Sharma");
      expect(result.wordCount).toBeGreaterThanOrEqual(65);
      expect(result.wordCount).toBeLessThanOrEqual(165);
      expect(result.factsUsed.length).toBeGreaterThanOrEqual(3);
    }
  });

  it("detects real shared school/company connections and never invents unverified connections", () => {
    // User shares company "Bureau" and school "IIT Bombay" with Soham Ganatra
    const matchedProfile: UserProfile = {
      ...SAMPLE_DEMO_PROFILE,
      university: "IIT Bombay",
      previousCompanies: ["Bureau"],
    };

    const withOverlap = generateGroundedColdEmail({
      profile: matchedProfile,
      founder,
      startup,
      tone: "Professional",
    });
    expect(withOverlap.factsUsed.some((f) => f.label === "Shared Alma Mater")).toBe(true);
    expect(
      withOverlap.factsUsed.some((f) => f.label === "Shared Prior Organization")
    ).toBe(true);

    // User from an unrelated school/company must NOT invent IIT Bombay or Bureau
    const unrelatedProfile: UserProfile = {
      ...SAMPLE_DEMO_PROFILE,
      university: "Anna University",
      previousCompanies: ["Zoho Corp"],
    };

    const withoutOverlap = generateGroundedColdEmail({
      profile: unrelatedProfile,
      founder,
      startup,
      tone: "Professional",
    });
    expect(
      withoutOverlap.factsUsed.some((f) => f.label === "Shared Alma Mater")
    ).toBe(false);
    expect(
      withoutOverlap.factsUsed.some((f) => f.label === "Shared Prior Organization")
    ).toBe(false);
    expect(withoutOverlap.body).not.toContain("IIT Bombay");
    expect(withoutOverlap.body).not.toContain("Bureau");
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

  it("validates email syntax, MX records, role accounts, disposable domains, and includes non-mailbox disclaimer", async () => {
    expect(MX_DISCLAIMER.toLowerCase()).toContain("does not prove an individual mailbox exists");

    const roleSyntax = validateEmailSyntax("careers@sarvam.ai");
    expect(roleSyntax.valid).toBe(true);
    expect(roleSyntax.isRoleAccount).toBe(true);
    expect(roleSyntax.isDisposableDomain).toBe(false);

    const disposableRes = await verifyEmailAddress("temp@mailinator.com", {
      skipDns: true,
    });
    expect(disposableRes.status).toBe("Risky");
    expect(disposableRes.isDisposableDomain).toBe(true);

    const syntaxOnlyRes = await verifyEmailAddress("founder@composio.dev", {
      skipDns: true,
    });
    expect(syntaxOnlyRes.status).toBe("Syntax Valid");
    expect(syntaxOnlyRes.disclaimer).toBe(MX_DISCLAIMER);

    // Mock DNS MX success
    vi.spyOn(dns, "resolveMx").mockResolvedValueOnce([
      { exchange: "aspmx.l.google.com", priority: 1 },
    ]);
    const mxOk = await verifyEmailAddress("founder@composio.dev");
    expect(mxOk.status).toBe("MX Validated");
    expect(mxOk.hasMxRecords).toBe(true);
    expect(mxOk.mxHosts).toEqual(["aspmx.l.google.com"]);
    expect(mxOk.disclaimer).toBe(MX_DISCLAIMER);

    // Mock DNS failure -> Risky (no MX)
    vi.spyOn(dns, "resolveMx").mockRejectedValueOnce(new Error("ENOTFOUND"));
    const mxFail = await verifyEmailAddress("nobody@invalid-domain-xyz.invalid");
    expect(mxFail.status).toBe("Risky");
    expect(mxFail.hasMxRecords).toBe(false);
    expect(mxFail.disclaimer).toBe(MX_DISCLAIMER);
  });

  it("blocks substring false-positive school matches like NIT/MIT inside ordinary words and honors word targets", () => {
    const founderCustomEdu = {
      ...founder,
      educationSummary: "Built community platforms at Limited Inc",
      priorCompanies: [],
    };
    const profileShortUni: UserProfile = {
      ...SAMPLE_DEMO_PROFILE,
      university: "NIT",
      previousCompanies: [],
    };

    const result = generateGroundedColdEmail({
      profile: profileShortUni,
      founder: founderCustomEdu,
      startup,
      tone: "Professional",
      preferredWordTarget: 90,
    });
    expect(result.factsUsed.some((f) => f.label === "Shared Alma Mater")).toBe(false);

    const detailedResult = generateGroundedColdEmail({
      profile: profileShortUni,
      founder: founderCustomEdu,
      startup,
      tone: "Professional",
      preferredWordTarget: 145,
    });
    expect(detailedResult.wordCount).toBeGreaterThan(result.wordCount);
  });
});
