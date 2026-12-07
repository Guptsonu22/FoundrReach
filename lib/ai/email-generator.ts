import type {
  EmailTone,
  FounderMatchResult,
  FounderRecord,
  GroundedFact,
  StartupRecord,
  UserProfile,
} from "@/types";
import { countWords } from "@/lib/utils";

export interface GeneratedEmailDraftPayload {
  subject: string;
  body: string;
  wordCount: number;
  factsUsed: GroundedFact[];
  warnings: string[];
  isFallback: boolean;
}

function hasBoundaryMatch(haystack: string | null | undefined, needle: string): boolean {
  const cleanNeedle = needle.trim();
  if (!haystack || cleanNeedle.length < 3) return false;
  const escaped = cleanNeedle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^a-z0-9])${escaped}($|[^a-z0-9])`, "i").test(haystack);
}

function formatList(items: string[], max = 3): string {
  const clean = items.map((s) => s.trim()).filter(Boolean).slice(0, max);
  if (clean.length === 0) return "";
  if (clean.length === 1) return clean[0];
  if (clean.length === 2) return `${clean[0]} and ${clean[1]}`;
  return `${clean.slice(0, -1).join(", ")}, and ${clean[clean.length - 1]}`;
}

function buildSubjectLine(
  tone: EmailTone,
  profile: UserProfile,
  startup: StartupRecord,
  overlappingSkills: string[]
): string {
  const targetRole = profile.preferredRoles[0] || "Engineering";
  const topSkill = overlappingSkills[0] || profile.skills[0] || startup.industry;

  if (tone === "Direct") {
    return `${targetRole} interest at ${startup.name} (${topSkill})`;
  }
  if (tone === "Friendly") {
    return `Following ${startup.name}'s work in ${startup.subSector || startup.industry}`;
  }
  return `${targetRole} inquiry: ${startup.name} (${topSkill})`;
}

export function generateGroundedColdEmail(params: {
  profile: UserProfile;
  founder: FounderRecord;
  startup: StartupRecord;
  match?: FounderMatchResult | null;
  tone?: EmailTone;
  preferredWordTarget?: number;
}): GeneratedEmailDraftPayload {
  const tone: EmailTone = params.tone ?? "Professional";
  const { profile, founder, startup, match } = params;

  const factsUsed: GroundedFact[] = [];
  const warnings: string[] = [];

  const userName = profile.fullName.replace(/\s*\(Sample Demo Profile\)/i, "").trim();
  const overlappingSkills = match?.explanation.overlappingSkills ?? [];
  const overlappingInterests = match?.explanation.overlappingInterests ?? [];

  const verifiedSkills =
    overlappingSkills.length > 0
      ? overlappingSkills
      : profile.skills.length > 0
      ? profile.skills
      : profile.technologies;

  const hasUserName = Boolean(userName);
  const hasUserBackground =
    verifiedSkills.length > 0 ||
    profile.previousCompanies.length > 0 ||
    Boolean(profile.university.trim()) ||
    profile.projects.length > 0;

  const hasFounderDetail = Boolean(founder.backgroundSummary.trim() && startup.description.trim());

  if (!hasUserName) {
    warnings.push("Your profile name is empty. Fill in your name before sending.");
  }
  if (!hasUserBackground) {
    warnings.push(
      "Insufficient verified background facts in your profile (skills, university, projects, or experience). Generated a transparent fallback email."
    );
  }
  if (overlappingSkills.length === 0 && overlappingInterests.length === 0) {
    warnings.push(
      "No exact overlapping skill or interest tags were detected between your profile and this startup; review the bridge paragraph carefully."
    );
  }
  if (!hasFounderDetail) {
    warnings.push("Founder background summary is minimal; avoid adding unverified assumptions.");
  }

  // Record only verified facts used in the email
  factsUsed.push({
    source: "Founder Record",
    label: "Founder & Role",
    value: `${founder.fullName} (${founder.role})`,
  });
  factsUsed.push({
    source: "Startup Record",
    label: "Startup Focus",
    value: `${startup.name} - ${startup.subSector || startup.industry} (${startup.indiaHub})`,
  });

  if (verifiedSkills.length > 0) {
    factsUsed.push({
      source: "User Profile",
      label: overlappingSkills.length > 0 ? "Overlapping Skills" : "Verified Skills",
      value: formatList(verifiedSkills, 4),
    });
  }
  if (profile.university.trim()) {
    factsUsed.push({
      source: "User Profile",
      label: "Education",
      value: profile.graduationYear
        ? `${profile.university} (${profile.graduationYear})`
        : profile.university,
    });
  }
  if (profile.previousCompanies.length > 0) {
    factsUsed.push({
      source: "User Profile",
      label: "Prior Experience",
      value: formatList(profile.previousCompanies, 2),
    });
  }
  if (profile.projects.length > 0) {
    factsUsed.push({
      source: "User Profile",
      label: "Verified Project",
      value: profile.projects[0].name,
    });
  }
  if (overlappingInterests.length > 0) {
    factsUsed.push({
      source: "User Profile",
      label: "Shared Interest",
      value: formatList(overlappingInterests, 2),
    });
  }

  const subject = buildSubjectLine(tone, profile, startup, overlappingSkills);
  const greeting = `Hi ${founder.firstName},`;
  const signatureName = userName || "[Your Name]";

  // Transparent fallback if profile lacks verified details
  if (!hasUserBackground) {
    const targetRole = profile.preferredRoles[0] || "[Target Role]";
    const fallbackBody = [
      greeting,
      "",
      `I have been following ${startup.name}'s work in ${startup.subSector || startup.industry} from ${startup.indiaHub} and wanted to reach out directly.`,
      "",
      `I am currently exploring ${targetRole} opportunities with early and growth-stage teams in India. [Please add 1-2 sentences here summarizing your relevant projects, skills, or academic background before sending.]`,
      "",
      `If your team is open to chatting with builders passionate about ${startup.industry}, I would value a brief 15-minute conversation or guidance on how to contribute.`,
      "",
      "Best regards,",
      signatureName,
    ].join("\n");

    return {
      subject,
      body: fallbackBody,
      wordCount: countWords(fallbackBody),
      factsUsed,
      warnings,
      isFallback: true,
    };
  }

  // Build grounded paragraphs strictly from verified facts
  const startupFocusPhrase = startup.subSector
    ? `${startup.subSector.toLowerCase()} at ${startup.name}`
    : `${startup.industry.toLowerCase()} work at ${startup.name}`;

  const openerByTone: Record<EmailTone, string> = {
    Professional: `I am reaching out because of ${startup.name}'s work in ${startupFocusPhrase}, particularly given your focus on ${founder.domainFocus[0] || startup.industry}.`,
    Friendly: `I have been following what you and the team are building in ${startupFocusPhrase} and wanted to send a quick note.`,
    Direct: `I am writing to express interest in contributing to ${startup.name}'s engineering team around ${startupFocusPhrase}.`,
  };

  // Connection sentence built strictly from verified word-boundary overlaps
  const sharedSchool = hasBoundaryMatch(
    founder.educationSummary,
    profile.university
  );

  const sharedCompany = profile.previousCompanies.find((userCompany) => {
    const cleanUserComp = userCompany.trim().toLowerCase();
    if (cleanUserComp.length < 2) return false;
    return founder.priorCompanies.some((fc) => {
      const cleanFc = fc.trim().toLowerCase();
      return (
        cleanFc === cleanUserComp ||
        (cleanUserComp.length >= 4 &&
          (cleanFc.includes(cleanUserComp) || cleanUserComp.includes(cleanFc)))
      );
    });
  });

  if (sharedSchool) {
    factsUsed.push({
      source: "Founder Record",
      label: "Shared Alma Mater",
      value: profile.university.trim(),
    });
  }
  if (sharedCompany) {
    factsUsed.push({
      source: "Founder Record",
      label: "Shared Prior Organization",
      value: sharedCompany,
    });
  }

  let connectionSentence = "";
  if (sharedSchool && overlappingSkills.length > 0) {
    connectionSentence = `Like you, I studied at ${profile.university}, and I have hands-on experience with ${formatList(overlappingSkills, 3)} that aligns directly with your stack.`;
  } else if (sharedCompany) {
    connectionSentence = `I noticed we both spent time at ${sharedCompany}, and my technical work in ${formatList(verifiedSkills, 3) || startup.industry} aligns closely with what you are building.`;
  } else if (overlappingSkills.length > 0) {
    connectionSentence = `My background in ${formatList(overlappingSkills, 3)} overlaps closely with the technical foundation behind ${startup.name}.`;
  } else if (overlappingInterests.length > 0) {
    connectionSentence = `My focus on ${formatList(overlappingInterests, 2)} aligns with ${startup.name}'s direction in ${startup.subSector || startup.industry}.`;
  } else {
    connectionSentence = `With your work scaling ${startup.name} in ${startup.indiaHub}, your engineering focus stood out while I researched Indian startups in ${startup.industry}.`;
  }

  // Background sentence built strictly from verified user profile facts
  const backgroundParts: string[] = [];
  if (profile.university.trim()) {
    const gradSuffix = profile.graduationYear ? ` (${profile.graduationYear})` : "";
    backgroundParts.push(`I am from ${profile.university}${gradSuffix}`);
  }
  if (profile.previousCompanies.length > 0) {
    backgroundParts.push(
      `previously worked with ${formatList(profile.previousCompanies, 2)}`
    );
  }
  if (profile.projects.length > 0) {
    backgroundParts.push(`recently built ${profile.projects[0].name}`);
  } else if (verifiedSkills.length > 0) {
    backgroundParts.push(`work primarily with ${formatList(verifiedSkills, 3)}`);
  }

  const targetWords = params.preferredWordTarget ?? 115;
  const isConciseMode = targetWords <= 95;
  const isDetailedMode = targetWords >= 135;

  let backgroundSentence = "";
  if (isConciseMode) {
    backgroundSentence =
      backgroundParts.length > 0
        ? `${backgroundParts.slice(0, 2).join(", and ")}.`.replace(/^i /, "I ")
        : `I work with ${formatList(verifiedSkills, 3)}.`;
  } else if (isDetailedMode && profile.projects[0]?.description) {
    const baseIntro =
      backgroundParts.length > 0
        ? `${backgroundParts.join(", and ")}.`.replace(/^i /, "I ")
        : `I focus on ${formatList(verifiedSkills, 4)}.`;
    const snippet = profile.projects[0].description.trim().replace(/\.$/, "");
    backgroundSentence = snippet
      ? `${baseIntro} Specifically, I worked on: ${snippet}.`
      : baseIntro;
  } else {
    backgroundSentence =
      backgroundParts.length > 0
        ? `${backgroundParts.join(", and ")}.`.replace(/^i /, "I ")
        : `I focus on ${formatList(verifiedSkills, 4)}.`;
  }

  const targetRole = profile.preferredRoles[0] || "Founding / Full-Stack Engineer";
  const ctaByTone: Record<EmailTone, string> = {
    Professional: `I would appreciate the chance to be considered for ${targetRole} opportunities at ${startup.name} and share my work if you have 15 minutes this week.`,
    Friendly: `Would you be open to a quick 15-minute chat or pointing me to the right person on your team for ${targetRole} roles?`,
    Direct: `If you are hiring for ${targetRole} roles, I would welcome a brief 15-minute call to share relevant work.`,
  };

  const closingByTone: Record<EmailTone, string> = {
    Professional: "Best regards,",
    Friendly: "Warm regards,",
    Direct: "Best,",
  };

  const body = [
    greeting,
    "",
    `${openerByTone[tone]} ${connectionSentence}`,
    "",
    `${backgroundSentence} ${ctaByTone[tone]}`,
    "",
    closingByTone[tone],
    signatureName,
  ].join("\n");

  return {
    subject,
    body,
    wordCount: countWords(body),
    factsUsed,
    warnings,
    isFallback: false,
  };
}
