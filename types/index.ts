export type AppMode = "supabase" | "demo";

export type DataConfidence = "high" | "medium" | "low";

export type VerificationStatus =
  | "Verified Public Source"
  | "Partially Verified"
  | "Unverified"
  | "Demo Sample";

export type EmailVerificationStatus =
  | "Unknown"
  | "Syntax Valid"
  | "MX Validated"
  | "Provider Verified"
  | "Risky";

export type EmailDiscoveryMethod =
  | "Official Website"
  | "Careers Page"
  | "Public Press / Directory"
  | "Manual Research"
  | "Unavailable";

export type EmailTone = "Professional" | "Friendly" | "Direct";

export type OutreachStatus =
  | "Saved"
  | "Draft"
  | "Ready for review"
  | "Test sent"
  | "Follow-up planned"
  | "Replied"
  | "Archived";

export interface EducationEntry {
  institution: string;
  degree: string;
  field?: string;
  graduationYear?: string;
}

export interface ExperienceEntry {
  company: string;
  role: string;
  duration?: string;
  summary?: string;
}

export interface ProjectEntry {
  name: string;
  description: string;
  technologies: string[];
  url?: string;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  mode: AppMode;
  createdAt: string;
}

export interface UserProfile {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  headline: string;
  education: EducationEntry[];
  university: string;
  graduationYear: string;
  yearsOfExperience: number;
  experience: ExperienceEntry[];
  previousCompanies: string[];
  skills: string[];
  technologies: string[];
  projects: ProjectEntry[];
  preferredRoles: string[];
  preferredLocations: string[];
  preferredStages: string[];
  interests: string[];
  careerGoals: string;
  resumeFileName?: string | null;
  resumeParsedAt?: string | null;
  updatedAt: string;
}

export interface ExtractedField<T> {
  value: T;
  confidence: "high" | "medium" | "low";
  evidence?: string;
  uncertain: boolean;
}

export interface ParsedResumeResult {
  fileName: string;
  fileType: "pdf" | "docx" | "txt";
  fileSizeBytes: number;
  charCount: number;
  rawTextPreview: string;
  fullName: ExtractedField<string>;
  email: ExtractedField<string>;
  university: ExtractedField<string>;
  graduationYear: ExtractedField<string>;
  educationSummary: ExtractedField<string>;
  skills: ExtractedField<string[]>;
  technologies: ExtractedField<string[]>;
  previousCompanies: ExtractedField<string[]>;
  experienceEntries: ExtractedField<ExperienceEntry[]>;
  projects: ExtractedField<ProjectEntry[]>;
  warnings: string[];
}

export interface StartupRecord {
  id: string;
  slug: string;
  name: string;
  officialWebsite: string;
  industry: string;
  subSector: string;
  headquarters: string;
  indiaHub: string;
  description: string;
  stage: string;
  fundingSummary: string;
  technologies: string[];
  hiringRelevance: string;
  careersUrl?: string | null;
  publicContactEmail?: string | null;
  sourceUrls: string[];
  dataLastChecked: string;
  dataConfidence: DataConfidence;
  verificationStatus?: VerificationStatus;
  isSampleSeed: boolean;
  isDemoData?: boolean;
}

export interface FounderRecord {
  id: string;
  startupId: string;
  fullName: string;
  firstName: string;
  role: string;
  publicProfileUrl?: string | null;
  profileAvailability: "Official Bio" | "Public Reference" | "Unavailable";
  educationSummary: string | null;
  priorCompanies: string[];
  backgroundSummary: string;
  domainFocus: string[];
  publicEmail?: string | null;
  emailAvailability:
    | "Public Company Contact Only"
    | "Public Founder Email"
    | "Unavailable"
    | "User Researched";
  emailVerificationStatus: EmailVerificationStatus;
  emailDiscoveryMethod: EmailDiscoveryMethod;
  emailSourceUrl?: string | null;
  mxRecordsSummary?: string | null;
  sourceUrls: string[];
  dataLastChecked: string;
  dataConfidence: DataConfidence;
  verificationStatus?: VerificationStatus;
  isCustom?: boolean;
  isDemoData?: boolean;
}

export interface MatchingWeights {
  semantic: number;
  skills: number;
  industryInterest: number;
  locationCareer: number;
}

export type CompatibilityCategory =
  | "Strong Match"
  | "Good Fit"
  | "Moderate Fit"
  | "Low Compatibility";

export interface MatchScoreBreakdown {
  overall: number;
  semantic: number;
  skills: number;
  industryInterest: number;
  locationCareer: number;
  compatibilityCategory?: CompatibilityCategory;
}

export interface MatchExplanation {
  whyRelevant: string;
  overlappingSkills: string[];
  overlappingInterests: string[];
  matchedCharacteristics: string[];
  supportingEvidence: string[];
}

export interface FounderMatchResult {
  founder: FounderRecord;
  startup: StartupRecord;
  score: MatchScoreBreakdown;
  explanation: MatchExplanation;
  engineUsed: "all-MiniLM-L6-v2" | "tfidf-cosine-fallback";
  computedAt: string;
}

export interface GroundedFact {
  source: "User Profile" | "Founder Record" | "Startup Record";
  label: string;
  value: string;
}

export interface EmailDraft {
  id: string;
  founderId: string;
  startupId: string;
  tone: EmailTone;
  subject: string;
  body: string;
  wordCount: number;
  factsUsed: GroundedFact[];
  warnings: string[];
  isFallback: boolean;
  status: "Draft" | "Ready for review" | "Test sent";
  createdAt: string;
  updatedAt: string;
}

export interface EmailVerificationResult {
  email: string;
  syntaxValid: boolean;
  domain: string;
  hasMxRecords: boolean;
  mxHosts: string[];
  isRoleAccount: boolean;
  isDisposableDomain: boolean;
  status: EmailVerificationStatus;
  disclaimer: string;
  checkedAt: string;
}

export interface TestEmailOutboxItem {
  id: string;
  draftId?: string | null;
  founderId: string;
  founderName: string;
  startupName: string;
  to: string;
  subject: string;
  body: string;
  deliveryMode: "smtp" | "simulated";
  status: "Sent (Test SMTP)" | "Simulated (Demo Outbox)";
  messageId?: string | null;
  safetyNote: string;
  sentAt: string;
}

export interface OutreachTimelineEvent {
  id: string;
  type:
    | "saved"
    | "draft_created"
    | "draft_updated"
    | "status_changed"
    | "test_sent"
    | "note_added"
    | "email_researched";
  description: string;
  timestamp: string;
}

export interface OutreachRecord {
  id: string;
  founderId: string;
  startupId: string;
  status: OutreachStatus;
  notes: string;
  nextFollowUpDate?: string | null;
  activeDraftId?: string | null;
  timeline: OutreachTimelineEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface EmailResearchOverride {
  founderId: string;
  email: string;
  sourceUrl: string;
  discoveryMethod: EmailDiscoveryMethod;
  verificationStatus: EmailVerificationStatus;
  mxRecordsSummary?: string | null;
  updatedAt: string;
}

export interface AppSettings {
  matchingWeights: MatchingWeights;
  defaultEmailTone: EmailTone;
  preferredWordTarget: number;
  enableLocalEmbeddings: boolean;
}

export interface EmailSafetyConfig {
  smtpConfigured: boolean;
  testEmailToConfigured: boolean;
  maskedTestEmailTo: string | null;
  allowSimulatedDemoOutbox: boolean;
}
