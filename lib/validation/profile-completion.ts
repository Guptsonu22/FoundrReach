import type { UserProfile } from "@/types";

export interface ProfileCompletionItem {
  key: string;
  label: string;
  completed: boolean;
  weight: number;
}

export interface ProfileCompletionSummary {
  percentage: number;
  completedCount: number;
  totalCount: number;
  items: ProfileCompletionItem[];
  missingLabels: string[];
}

export function computeProfileCompletion(
  profile: UserProfile
): ProfileCompletionSummary {
  const items: ProfileCompletionItem[] = [
    {
      key: "identity",
      label: "Name & verified email",
      completed: Boolean(profile.fullName.trim() && profile.email.includes("@")),
      weight: 15,
    },
    {
      key: "education",
      label: "University & education",
      completed: Boolean(profile.university.trim()),
      weight: 12,
    },
    {
      key: "skills",
      label: "Core skills & technologies (3+)",
      completed: profile.skills.length + profile.technologies.length >= 3,
      weight: 18,
    },
    {
      key: "experience",
      label: "Work experience or companies",
      completed:
        profile.experience.length > 0 || profile.previousCompanies.length > 0,
      weight: 15,
    },
    {
      key: "projects",
      label: "Key projects",
      completed: profile.projects.some((p) => Boolean(p.name.trim())),
      weight: 10,
    },
    {
      key: "roles",
      label: "Preferred job roles",
      completed: profile.preferredRoles.length > 0,
      weight: 10,
    },
    {
      key: "cities",
      label: "Preferred cities",
      completed: profile.preferredLocations.length > 0,
      weight: 10,
    },
    {
      key: "goals",
      label: "Interests & career goals",
      completed: Boolean(
        profile.interests.length > 0 && profile.careerGoals.trim().length >= 20
      ),
      weight: 10,
    },
  ];

  const earned = items
    .filter((i) => i.completed)
    .reduce((sum, i) => sum + i.weight, 0);
  const completedCount = items.filter((i) => i.completed).length;
  const missingLabels = items.filter((i) => !i.completed).map((i) => i.label);

  return {
    percentage: Math.min(100, Math.max(0, earned)),
    completedCount,
    totalCount: items.length,
    items,
    missingLabels,
  };
}
