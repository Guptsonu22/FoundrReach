import type { AppSettings, UserProfile } from "@/types";

export const DEMO_USER_ID = "demo-user-001";

export const SAMPLE_DEMO_PROFILE: UserProfile = {
  id: "prof_demo_001",
  userId: DEMO_USER_ID,
  fullName: "Aarav Sharma (Sample Demo Profile)",
  email: "demo-applicant@foundrreach.local",
  headline: "Full-Stack & Applied AI Engineer (Sample Profile)",
  education: [
    {
      institution: "IIT Bombay",
      degree: "B.Tech",
      field: "Computer Science and Engineering",
      graduationYear: "2025",
    },
  ],
  university: "IIT Bombay",
  graduationYear: "2025",
  yearsOfExperience: 1,
  experience: [
    {
      company: "Early-Stage SaaS Internship",
      role: "Software Engineering Intern",
      duration: "May 2024 - Aug 2024",
      summary: "Built Next.js workflow dashboards, PostgreSQL APIs, and automated evaluation scripts.",
    },
  ],
  previousCompanies: ["Early-Stage SaaS Internship"],
  skills: [
    "TypeScript",
    "React",
    "Next.js",
    "Python",
    "PostgreSQL",
    "AI Agents",
    "REST APIs",
    "Product Engineering",
  ],
  technologies: ["TypeScript", "Next.js", "Python", "PostgreSQL", "Docker", "PyTorch", "MCP"],
  projects: [
    {
      name: "DocuQuery Workflow Engine",
      description:
        "Built an open-source document indexing and semantic retrieval tool using Transformers.js embeddings and Postgres.",
      technologies: ["TypeScript", "Next.js", "PostgreSQL", "Embeddings"],
    },
  ],
  preferredRoles: ["Founding Engineer", "Full-Stack Engineer", "AI Product Engineer"],
  preferredLocations: ["Bengaluru", "Remote", "Mumbai"],
  preferredStages: ["Seed", "Series A", "Series B"],
  interests: ["AI Agents", "Developer Tools", "Open Source", "FinTech APIs"],
  careerGoals:
    "Join a high-ownership Indian startup founding team as a full-stack or AI product engineer building developer tools or agentic workflows.",
  resumeFileName: null,
  resumeParsedAt: null,
  updatedAt: "2026-12-06T00:00:00.000Z",
};

export const DEFAULT_APP_SETTINGS: AppSettings = {
  matchingWeights: {
    semantic: 0.5,
    skills: 0.25,
    industryInterest: 0.15,
    locationCareer: 0.1,
  },
  defaultEmailTone: "Professional",
  preferredWordTarget: 115,
  enableLocalEmbeddings: true,
};
