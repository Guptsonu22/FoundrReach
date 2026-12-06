import type { CompatibilityCategory, MatchingWeights } from "@/types";

export const DEFAULT_WEIGHTS: MatchingWeights = {
  semantic: 0.5,
  skills: 0.25,
  industryInterest: 0.15,
  locationCareer: 0.1,
};

export function getCompatibilityCategory(
  overallScore: number
): CompatibilityCategory {
  if (overallScore >= 75) return "Strong Match";
  if (overallScore >= 50) return "Good Fit";
  if (overallScore >= 25) return "Moderate Fit";
  return "Low Compatibility";
}

export function getCategoryBadgeVariant(
  category: CompatibilityCategory
): "success" | "blue" | "warning" | "secondary" {
  if (category === "Strong Match") return "success";
  if (category === "Good Fit") return "blue";
  if (category === "Moderate Fit") return "warning";
  return "secondary";
}

export function normalizeWeightsClient(
  weights?: Partial<MatchingWeights>
): MatchingWeights {
  const semantic = Math.max(0, weights?.semantic ?? DEFAULT_WEIGHTS.semantic);
  const skills = Math.max(0, weights?.skills ?? DEFAULT_WEIGHTS.skills);
  const industryInterest = Math.max(
    0,
    weights?.industryInterest ?? DEFAULT_WEIGHTS.industryInterest
  );
  const locationCareer = Math.max(
    0,
    weights?.locationCareer ?? DEFAULT_WEIGHTS.locationCareer
  );
  const total = semantic + skills + industryInterest + locationCareer;
  if (total <= 0) return { ...DEFAULT_WEIGHTS };
  return {
    semantic: semantic / total,
    skills: skills / total,
    industryInterest: industryInterest / total,
    locationCareer: locationCareer / total,
  };
}
