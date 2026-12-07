import type {
  FounderMatchResult,
  FounderRecord,
  MatchExplanation,
  MatchingWeights,
  MatchScoreBreakdown,
  StartupRecord,
  UserProfile,
} from "@/types";
import {
  computeTransformerSimilarities,
  type FeatureExtractionPipeline,
} from "@/lib/ai/embeddings";
import { computeTfidfSimilarities, normalizePhrase, tokenizeText } from "@/lib/scoring/tfidf";
import { getCompatibilityCategory } from "@/lib/scoring/categories";

export const DEFAULT_MATCHING_WEIGHTS: MatchingWeights = {
  semantic: 0.5,
  skills: 0.25,
  industryInterest: 0.15,
  locationCareer: 0.1,
};

export { getCompatibilityCategory };

export function normalizeWeights(weights?: Partial<MatchingWeights>): MatchingWeights {
  const merged: MatchingWeights = {
    semantic: Math.max(0, weights?.semantic ?? DEFAULT_MATCHING_WEIGHTS.semantic),
    skills: Math.max(0, weights?.skills ?? DEFAULT_MATCHING_WEIGHTS.skills),
    industryInterest: Math.max(
      0,
      weights?.industryInterest ?? DEFAULT_MATCHING_WEIGHTS.industryInterest
    ),
    locationCareer: Math.max(
      0,
      weights?.locationCareer ?? DEFAULT_MATCHING_WEIGHTS.locationCareer
    ),
  };

  const total =
    merged.semantic + merged.skills + merged.industryInterest + merged.locationCareer;
  if (total <= 0) return { ...DEFAULT_MATCHING_WEIGHTS };

  return {
    semantic: merged.semantic / total,
    skills: merged.skills / total,
    industryInterest: merged.industryInterest / total,
    locationCareer: merged.locationCareer / total,
  };
}

export function buildUserSemanticText(profile: UserProfile): string {
  const parts: string[] = [
    profile.headline,
    profile.university,
    ...profile.skills,
    ...profile.technologies,
    ...profile.interests,
    ...profile.preferredRoles,
    ...profile.preferredLocations,
    ...profile.previousCompanies,
    ...profile.experience.map((e) => `${e.role} ${e.company} ${e.summary ?? ""}`),
    ...profile.projects.map(
      (p) => `${p.name} ${p.description} ${p.technologies.join(" ")}`
    ),
    profile.careerGoals,
  ];
  return parts.filter(Boolean).join(" ").trim();
}

export function buildFounderSemanticText(
  founder: FounderRecord,
  startup: StartupRecord
): string {
  return [
    founder.fullName,
    founder.role,
    founder.educationSummary,
    founder.backgroundSummary,
    ...founder.priorCompanies,
    ...founder.domainFocus,
    startup.name,
    startup.industry,
    startup.subSector,
    startup.stage,
    startup.headquarters,
    startup.indiaHub,
    startup.description,
    startup.hiringRelevance,
    ...startup.technologies,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();
}

function findOverlappingTerms(userTerms: string[], targetTerms: string[], targetCorpus: string): string[] {
  const normalizedTargetSet = new Set(targetTerms.map(normalizePhrase));
  const targetTokens = new Set(tokenizeText(targetCorpus));
  const matches: string[] = [];
  const seen = new Set<string>();

  for (const term of userTerms) {
    const clean = term.trim();
    if (!clean) continue;
    const norm = normalizePhrase(clean);
    if (seen.has(norm)) continue;

    const termTokens = tokenizeText(clean);
    const directSetHit = normalizedTargetSet.has(norm);
    const longSubstringHit =
      norm.length >= 4 &&
      Array.from(normalizedTargetSet).some(
        (target) =>
          target.length >= 4 && (target.includes(norm) || norm.includes(target))
      );
    const tokenOverlapHit =
      termTokens.length > 0 && termTokens.every((t) => targetTokens.has(t));

    if (directSetHit || longSubstringHit || tokenOverlapHit) {
      seen.add(norm);
      matches.push(clean);
    }
  }

  return matches;
}

function computeSkillOverlap(
  profile: UserProfile,
  founder: FounderRecord,
  startup: StartupRecord
): { score: number; overlappingSkills: string[] } {
  const userSkills = Array.from(new Set([...profile.skills, ...profile.technologies])).filter(Boolean);
  if (userSkills.length === 0) {
    return { score: 0, overlappingSkills: [] };
  }

  const targetTerms = [
    ...startup.technologies,
    ...founder.domainFocus,
  ];
  const targetCorpus = `${startup.description} ${startup.hiringRelevance} ${founder.backgroundSummary} ${startup.technologies.join(" ")} ${founder.domainFocus.join(" ")}`;

  const overlappingSkills = findOverlappingTerms(userSkills, targetTerms, targetCorpus);
  const denominator = Math.max(1, Math.min(userSkills.length, Math.max(3, startup.technologies.length)));
  const rawRatio = overlappingSkills.length / denominator;
  return {
    score: Math.round(Math.min(1, rawRatio) * 100),
    overlappingSkills,
  };
}

function computeIndustryInterestOverlap(
  profile: UserProfile,
  founder: FounderRecord,
  startup: StartupRecord
): { score: number; overlappingInterests: string[] } {
  const userInterests = Array.from(
    new Set([...profile.interests, ...tokenizeText(profile.careerGoals).slice(0, 12)])
  ).filter(Boolean);

  if (profile.interests.length === 0 && !profile.careerGoals.trim()) {
    return { score: 0, overlappingInterests: [] };
  }

  const targetTerms = [
    startup.industry,
    startup.subSector,
    ...founder.domainFocus,
    ...startup.technologies,
  ];
  const targetCorpus = `${startup.industry} ${startup.subSector} ${startup.description} ${founder.domainFocus.join(" ")} ${founder.backgroundSummary}`;

  const explicitMatches = findOverlappingTerms(profile.interests, targetTerms, targetCorpus);
  const goalTokens = new Set(tokenizeText(profile.careerGoals));
  const targetTermsCorpus = targetTerms.join(" ");
  const targetTermTokens = new Set(tokenizeText(targetTermsCorpus));
  const corpusTokens = new Set(tokenizeText(targetCorpus));

  let goalHits = 0;
  for (const token of goalTokens) {
    if (corpusTokens.has(token)) goalHits += 1;
  }

  const interestDenom = Math.max(1, Math.min(4, profile.interests.length || 1));
  const explicitScore = Math.min(1, explicitMatches.length / interestDenom);
  const goalScore = goalTokens.size > 0 ? Math.min(1, goalHits / Math.min(5, goalTokens.size)) : 0;

  const combined =
    profile.interests.length > 0 && goalTokens.size > 0
      ? explicitScore * 0.65 + goalScore * 0.35
      : Math.max(explicitScore, goalScore);

  const overlappingInterests =
    explicitMatches.length > 0
      ? explicitMatches
      : userInterests
          .filter((t) => targetTermTokens.has(normalizePhrase(t)))
          .slice(0, 3);

  return {
    score: Math.round(combined * 100),
    overlappingInterests,
  };
}

function computeLocationAndCareerScore(
  profile: UserProfile,
  founder: FounderRecord,
  startup: StartupRecord
): { score: number; matchedCharacteristics: string[] } {
  const characteristics: string[] = [];
  let points = 0;
  let maxPoints = 0;

  // 1. Location preference
  if (profile.preferredLocations.length > 0) {
    maxPoints += 45;
    const normalizedPrefs = profile.preferredLocations.map(normalizePhrase);
    const startupLoc = normalizePhrase(`${startup.indiaHub} ${startup.headquarters}`);
    const exactLocMatch = normalizedPrefs.find(
      (loc) => loc !== "remote" && startupLoc.includes(loc)
    );

    if (exactLocMatch) {
      points += 45;
      characteristics.push(`Location match: ${startup.indiaHub}`);
    } else if (normalizedPrefs.includes("remote")) {
      points += 25;
      characteristics.push(`Remote preference noted (HQ: ${startup.indiaHub})`);
    }
  }

  // 2. Stage preference
  if (profile.preferredStages.length > 0) {
    maxPoints += 30;
    const stageNorm = normalizePhrase(startup.stage);
    const stageHit = profile.preferredStages.some((s) =>
      stageNorm.includes(normalizePhrase(s))
    );
    if (stageHit) {
      points += 30;
      characteristics.push(`Stage match: ${startup.stage}`);
    }
  }

  // 3. Role / hiring relevance (token-aware match to avoid generic substring hits)
  if (profile.preferredRoles.length > 0) {
    maxPoints += 25;
    const roleCorpus = `${startup.hiringRelevance} ${startup.description} ${founder.role}`.toLowerCase();
    const roleCorpusTokens = new Set(tokenizeText(roleCorpus));
    const matchedRole = profile.preferredRoles.find((role) => {
      const cleanRole = role.trim().toLowerCase();
      if (!cleanRole) return false;
      if (roleCorpus.includes(cleanRole)) return true;
      const tokens = tokenizeText(role);
      if (tokens.length === 0) return false;
      const hits = tokens.filter((token) => roleCorpusTokens.has(token)).length;
      return tokens.length === 1 ? hits === 1 : hits >= Math.min(2, tokens.length);
    });
    if (matchedRole) {
      points += 25;
      characteristics.push(`Role alignment: ${matchedRole}`);
    }
  }

  // 4. Shared institution bonus (fact-based only)
  if (profile.university.trim()) {
    const uniTokens = tokenizeText(profile.university);
    const founderEdu = (founder.educationSummary ?? "").toLowerCase();
    if (
      uniTokens.length >= 2 &&
      founderEdu.includes(profile.university.trim().toLowerCase())
    ) {
      characteristics.push(`Shared alma mater: ${profile.university}`);
    }
  }

  if (maxPoints === 0) {
    return { score: 0, matchedCharacteristics: characteristics };
  }

  return {
    score: Math.round((points / maxPoints) * 100),
    matchedCharacteristics: characteristics,
  };
}

function buildExplanation(
  profile: UserProfile,
  founder: FounderRecord,
  startup: StartupRecord,
  overlappingSkills: string[],
  overlappingInterests: string[],
  matchedCharacteristics: string[],
  scoreBreakdown: MatchScoreBreakdown,
  weights: MatchingWeights,
  engineUsed: "all-MiniLM-L6-v2" | "tfidf-cosine-fallback"
): MatchExplanation {
  const supportingEvidence: string[] = [];

  supportingEvidence.push(
    `Score breakdown (${engineUsed}): ${scoreBreakdown.semantic}% semantic (${Math.round(weights.semantic * 100)}%) + ${scoreBreakdown.skills}% skills (${Math.round(weights.skills * 100)}%) + ${scoreBreakdown.industryInterest}% industry/interest (${Math.round(weights.industryInterest * 100)}%) + ${scoreBreakdown.locationCareer}% location/career (${Math.round(weights.locationCareer * 100)}%) = ${scoreBreakdown.overall}% overall.`
  );

  if (overlappingSkills.length > 0) {
    supportingEvidence.push(
      `Your verified skills (${overlappingSkills.join(", ")}) overlap with ${startup.name}'s stack (${startup.technologies.slice(0, 4).join(", ")}).`
    );
  }
  if (overlappingInterests.length > 0) {
    supportingEvidence.push(
      `Shared interests (${overlappingInterests.join(", ")}) align with ${startup.industry}${startup.subSector ? ` / ${startup.subSector}` : ""}.`
    );
  }
  if (matchedCharacteristics.length > 0) {
    supportingEvidence.push(matchedCharacteristics.join(" | "));
  }
  if (
    overlappingSkills.length === 0 &&
    overlappingInterests.length === 0 &&
    matchedCharacteristics.length === 0
  ) {
    supportingEvidence.push(
      `Direct semantic cosine comparison (${scoreBreakdown.semantic}%) against ${founder.fullName}'s public profile at ${startup.name} (${startup.stage}, ${startup.indiaHub}).`
    );
  }

  let whyRelevant: string;
  if (overlappingSkills.length > 0 && overlappingInterests.length > 0) {
    whyRelevant = `${founder.fullName} (${founder.role}) leads ${startup.name} in ${startup.subSector}, matching your ${overlappingSkills.slice(0, 3).join(", ")} skills and ${overlappingInterests.slice(0, 2).join(", ")} focus.`;
  } else if (overlappingSkills.length > 0) {
    whyRelevant = `${startup.name} builds with ${overlappingSkills.slice(0, 3).join(", ")}, giving you a concrete technical bridge when reaching out to ${founder.fullName}.`;
  } else if (overlappingInterests.length > 0) {
    whyRelevant = `Your interest in ${overlappingInterests.slice(0, 2).join(", ")} aligns directly with ${startup.name}'s ${startup.subSector} mission.`;
  } else if (!profile.skills.length && !profile.interests.length && !profile.careerGoals.trim() && !profile.headline.trim()) {
    whyRelevant = `Profile background is still sparse. Add your skills, experience, or career goals to compute stronger personalized relevance with ${founder.fullName}.`;
  } else {
    whyRelevant = `Profile themes align with ${founder.fullName}'s background in ${founder.domainFocus.slice(0, 2).join(" & ") || startup.industry} at ${startup.name} (${scoreBreakdown.semantic}% cosine similarity).`;
  }

  return {
    whyRelevant,
    overlappingSkills,
    overlappingInterests,
    matchedCharacteristics,
    supportingEvidence,
  };
}

export async function rankFoundersForProfile(
  profile: UserProfile,
  founders: FounderRecord[],
  startups: StartupRecord[],
  options?: {
    weights?: Partial<MatchingWeights>;
    enableLocalEmbeddings?: boolean;
    customExtractor?: FeatureExtractionPipeline;
  }
): Promise<{
  matches: FounderMatchResult[];
  engineUsed: "all-MiniLM-L6-v2" | "tfidf-cosine-fallback";
}> {
  const weights = normalizeWeights(options?.weights);
  const startupMap = new Map(startups.map((s) => [s.id, s]));

  const validPairs = founders
    .map((founder) => ({ founder, startup: startupMap.get(founder.startupId) }))
    .filter((pair): pair is { founder: FounderRecord; startup: StartupRecord } => Boolean(pair.startup));

  const userDoc = buildUserSemanticText(profile);
  const founderDocs = validPairs.map(({ founder, startup }) =>
    buildFounderSemanticText(founder, startup)
  );

  let semanticScores: number[] = [];
  let engineUsed: "all-MiniLM-L6-v2" | "tfidf-cosine-fallback" = "tfidf-cosine-fallback";

  if (userDoc.trim().length > 0) {
    const transformerResult = await computeTransformerSimilarities(userDoc, founderDocs, {
      enabled: options?.enableLocalEmbeddings,
      extractor: options?.customExtractor,
    });
    if (transformerResult) {
      semanticScores = transformerResult.similarities;
      engineUsed = transformerResult.engineUsed;
    } else {
      semanticScores = computeTfidfSimilarities(userDoc, founderDocs);
      engineUsed = "tfidf-cosine-fallback";
    }
  } else {
    semanticScores = founderDocs.map(() => 0);
  }

  const computedAt = new Date().toISOString();

  const matches: FounderMatchResult[] = validPairs.map(({ founder, startup }, idx) => {
    // True clamped cosine similarity scaled strictly to 0-100 without fabrication or boost
    const rawSemantic = semanticScores[idx] ?? 0;
    const semanticPct = Math.round(Math.min(1, Math.max(0, rawSemantic)) * 100);

    const skillEval = computeSkillOverlap(profile, founder, startup);
    const interestEval = computeIndustryInterestOverlap(profile, founder, startup);
    const locationCareerEval = computeLocationAndCareerScore(profile, founder, startup);

    const overall = Math.round(
      semanticPct * weights.semantic +
        skillEval.score * weights.skills +
        interestEval.score * weights.industryInterest +
        locationCareerEval.score * weights.locationCareer
    );

    const score: MatchScoreBreakdown = {
      overall,
      semantic: semanticPct,
      skills: skillEval.score,
      industryInterest: interestEval.score,
      locationCareer: locationCareerEval.score,
      compatibilityCategory: getCompatibilityCategory(overall),
    };

    const explanation = buildExplanation(
      profile,
      founder,
      startup,
      skillEval.overlappingSkills,
      interestEval.overlappingInterests,
      locationCareerEval.matchedCharacteristics,
      score,
      weights,
      engineUsed
    );

    return {
      founder,
      startup,
      score,
      explanation,
      engineUsed,
      computedAt,
    };
  });

  matches.sort((a, b) => b.score.overall - a.score.overall);
  return { matches, engineUsed };
}
