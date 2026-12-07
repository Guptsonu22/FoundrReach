import { z } from "zod";

export function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

const httpUrlSchema = (message: string) =>
  z
    .string()
    .trim()
    .url(message)
    .refine(isSafeHttpUrl, "URL must start with http:// or https://");

export const educationEntrySchema = z.object({
  institution: z.string().trim().min(1).max(160),
  degree: z.string().trim().max(120).default(""),
  field: z.string().trim().max(120).optional(),
  graduationYear: z.string().trim().max(16).optional(),
});

export const experienceEntrySchema = z.object({
  company: z.string().trim().min(1).max(120),
  role: z.string().trim().min(1).max(120),
  duration: z.string().trim().max(80).optional(),
  summary: z.string().trim().max(500).optional(),
});

export const projectEntrySchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(500).default(""),
  technologies: z.array(z.string().trim().max(50)).max(15).default([]),
  url: httpUrlSchema("Project URL must be valid").max(300).optional().or(z.literal("")),
});

export const userProfileUpdateSchema = z.object({
  fullName: z.string().trim().min(1, "Full name is required").max(120),
  email: z.string().trim().email("Please provide a valid email address").max(254),
  headline: z.string().trim().max(180).default(""),
  education: z.array(educationEntrySchema).max(10).default([]),
  university: z.string().trim().max(160).default(""),
  graduationYear: z.string().trim().max(16).default(""),
  yearsOfExperience: z.number().min(0).max(50).default(0),
  experience: z.array(experienceEntrySchema).max(20).default([]),
  previousCompanies: z.array(z.string().trim().max(100)).max(20).default([]),
  skills: z.array(z.string().trim().max(60)).max(50).default([]),
  technologies: z.array(z.string().trim().max(60)).max(50).default([]),
  projects: z.array(projectEntrySchema).max(15).default([]),
  preferredRoles: z.array(z.string().trim().max(80)).max(15).default([]),
  preferredLocations: z.array(z.string().trim().max(80)).max(15).default([]),
  preferredStages: z.array(z.string().trim().max(60)).max(10).default([]),
  interests: z.array(z.string().trim().max(80)).max(25).default([]),
  careerGoals: z.string().trim().max(1200).default(""),
  resumeFileName: z.string().trim().max(200).nullable().optional(),
  resumeParsedAt: z.string().nullable().optional(),
});

export const matchingWeightsSchema = z.object({
  semantic: z.number().min(0).max(1),
  skills: z.number().min(0).max(1),
  industryInterest: z.number().min(0).max(1),
  locationCareer: z.number().min(0).max(1),
});

export const matchRequestSchema = z.object({
  profile: userProfileUpdateSchema.partial().optional(),
  weights: matchingWeightsSchema.partial().optional(),
  enableLocalEmbeddings: z.boolean().optional(),
});

export const emailGenerateSchema = z.object({
  founderId: z.string().trim().min(1),
  tone: z.enum(["Professional", "Friendly", "Direct"]).default("Professional"),
  profile: userProfileUpdateSchema.partial().optional(),
  preferredWordTarget: z.number().min(60).max(250).optional(),
});

export const emailDraftSaveSchema = z.object({
  id: z.string().trim().optional(),
  founderId: z.string().trim().min(1),
  startupId: z.string().trim().min(1),
  tone: z.enum(["Professional", "Friendly", "Direct"]),
  subject: z.string().trim().min(1, "Subject is required").max(200),
  body: z.string().trim().min(10, "Email body is too short").max(5000),
  factsUsed: z
    .array(
      z.object({
        source: z.enum(["User Profile", "Founder Record", "Startup Record"]),
        label: z.string(),
        value: z.string(),
      })
    )
    .default([]),
  warnings: z.array(z.string()).default([]),
  isFallback: z.boolean().default(false),
  status: z.enum(["Draft", "Ready for review", "Test sent"]).default("Draft"),
});

export const emailVerifySchema = z.object({
  email: z.string().trim().min(3).max(254),
  skipDns: z.boolean().optional(),
});

export const emailResearchSaveSchema = z.object({
  founderId: z.string().trim().min(1),
  email: z.string().trim().email("Enter a valid email address"),
  sourceUrl: httpUrlSchema("Provide a valid official source URL"),
  discoveryMethod: z.enum([
    "Official Website",
    "Careers Page",
    "Public Press / Directory",
    "Manual Research",
    "Unavailable",
  ]),
  verificationStatus: z.enum([
    "Unknown",
    "Syntax Valid",
    "MX Validated",
    "Provider Verified",
    "Risky",
  ]),
  mxRecordsSummary: z.string().trim().max(300).nullable().optional(),
});

export const sendTestEmailSchema = z.object({
  to: z.string().trim().email("Enter a valid test recipient email"),
  subject: z.string().trim().min(1, "Subject is required").max(200),
  body: z.string().trim().min(1, "Body is required").max(5000),
  founderId: z.string().trim().min(1),
  founderName: z.string().trim().min(1),
  startupName: z.string().trim().min(1),
  draftId: z.string().trim().nullable().optional(),
  demoProfileEmail: z.string().trim().email().nullable().optional(),
  simulateOnly: z.boolean().optional(),
});

export const outreachUpdateSchema = z.object({
  founderId: z.string().trim().min(1),
  startupId: z.string().trim().min(1),
  status: z.enum([
    "Saved",
    "Draft",
    "Ready for review",
    "Test sent",
    "Follow-up planned",
    "Replied",
    "Archived",
  ]),
  notes: z.string().max(2000).default(""),
  nextFollowUpDate: z.string().nullable().optional(),
  activeDraftId: z.string().nullable().optional(),
});

export const customStartupCreateSchema = z.object({
  startupName: z.string().trim().min(2).max(120),
  officialWebsite: httpUrlSchema("Official website must be a valid http(s) URL"),
  industry: z.string().trim().min(2).max(80),
  subSector: z.string().trim().max(100).default(""),
  headquarters: z.string().trim().min(2).max(120),
  description: z.string().trim().min(10).max(800),
  stage: z.string().trim().min(2).max(60),
  technologies: z.array(z.string().trim().max(50)).max(20).default([]),
  hiringRelevance: z.string().trim().max(300).default(""),
  sourceUrl: httpUrlSchema("Source URL must be a valid http(s) URL"),
  founderName: z.string().trim().min(2).max(120),
  founderRole: z.string().trim().min(2).max(100),
  founderBackground: z.string().trim().max(500).default(""),
  founderProfileUrl: httpUrlSchema("Founder profile URL must be valid")
    .optional()
    .or(z.literal("")),
});

export const customStartupUpdateSchema = z.object({
  id: z.string().trim().min(1, "Startup id is required"),
  startupName: z.string().trim().min(2).max(120).optional(),
  officialWebsite: httpUrlSchema("Official website must be a valid http(s) URL").optional(),
  industry: z.string().trim().min(2).max(80).optional(),
  subSector: z.string().trim().max(100).optional(),
  headquarters: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().min(10).max(800).optional(),
  stage: z.string().trim().min(2).max(60).optional(),
  technologies: z.array(z.string().trim().max(50)).max(20).optional(),
  hiringRelevance: z.string().trim().max(300).optional(),
  sourceUrl: httpUrlSchema("Source URL must be a valid http(s) URL").optional(),
  founderName: z.string().trim().min(2).max(120).optional(),
  founderRole: z.string().trim().min(2).max(100).optional(),
  founderBackground: z.string().trim().max(500).optional(),
  founderProfileUrl: httpUrlSchema("Founder profile URL must be valid")
    .optional()
    .or(z.literal("")),
});
