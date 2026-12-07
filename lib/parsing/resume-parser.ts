import type {
  ExperienceEntry,
  ExtractedField,
  ParsedResumeResult,
  ProjectEntry,
} from "@/types";

export const MAX_RESUME_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

export const KNOWN_SKILLS_CATALOG: string[] = [
  "TypeScript",
  "JavaScript",
  "Python",
  "Go",
  "Rust",
  "Java",
  "C++",
  "C",
  "Haskell",
  "SQL",
  "React",
  "Next.js",
  "Vue.js",
  "Node.js",
  "Express",
  "FastAPI",
  "Django",
  "Flask",
  "Spring Boot",
  "Tailwind CSS",
  "PostgreSQL",
  "MySQL",
  "MongoDB",
  "Redis",
  "Supabase",
  "GraphQL",
  "REST APIs",
  "Docker",
  "Kubernetes",
  "AWS",
  "GCP",
  "Azure",
  "Terraform",
  "Linux",
  "Git",
  "CI/CD",
  "PyTorch",
  "TensorFlow",
  "Transformers.js",
  "Hugging Face",
  "LLMs",
  "NLP",
  "Computer Vision",
  "AI Agents",
  "RAG",
  "Machine Learning",
  "Deep Learning",
  "WebRTC",
  "Playwright",
  "Vitest",
  "Jest",
  "Kafka",
  "React Native",
  "Flutter",
  "Kotlin",
  "Swift",
  "Embedded C",
  "ROS2",
  "Product Engineering",
  "System Design",
  "Microservices",
  "Distributed Systems",
  "Data Engineering",
  "Open Source",
  "Figma",
  "UI/UX Design",
];

const TECH_SET = new Set([
  "TypeScript",
  "JavaScript",
  "Python",
  "Go",
  "Rust",
  "Java",
  "C++",
  "Haskell",
  "React",
  "Next.js",
  "Vue.js",
  "Node.js",
  "FastAPI",
  "Django",
  "Spring Boot",
  "Tailwind CSS",
  "PostgreSQL",
  "MySQL",
  "MongoDB",
  "Redis",
  "Supabase",
  "GraphQL",
  "Docker",
  "Kubernetes",
  "AWS",
  "GCP",
  "Terraform",
  "PyTorch",
  "TensorFlow",
  "Transformers.js",
  "Hugging Face",
  "LLMs",
  "WebRTC",
  "Playwright",
  "Kafka",
  "React Native",
  "Flutter",
  "ROS2",
  "Embedded C",
]);

export function validateResumeFileMeta(
  fileName: string,
  mimeType: string,
  sizeBytes: number,
  bytes?: Uint8Array
): { valid: true; fileType: "pdf" | "docx" | "txt" } | { valid: false; error: string } {
  if (!fileName || !fileName.trim()) {
    return { valid: false, error: "File name is missing." };
  }
  if (sizeBytes <= 0) {
    return { valid: false, error: "The uploaded file is empty (0 bytes)." };
  }
  if (sizeBytes > MAX_RESUME_FILE_BYTES) {
    return {
      valid: false,
      error: `File size exceeds the 5 MB limit (${(sizeBytes / (1024 * 1024)).toFixed(2)} MB uploaded).`,
    };
  }

  const lower = fileName.trim().toLowerCase();
  const hasExplicitExt = /\.[^./\\]+$/.test(lower);
  const isPdf =
    lower.endsWith(".pdf") || (!hasExplicitExt && mimeType === "application/pdf");
  const isDocx =
    lower.endsWith(".docx") ||
    (!hasExplicitExt &&
      mimeType ===
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
  const isTxt =
    lower.endsWith(".txt") || (!hasExplicitExt && mimeType === "text/plain");

  if (isPdf) {
    if (bytes && bytes.length >= 4) {
      const header = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
      if (header !== "%PDF") {
        return {
          valid: false,
          error: "Invalid PDF signature. Ensure the file is a valid, uncorrupted PDF document.",
        };
      }
    }
    return { valid: true, fileType: "pdf" };
  }

  if (isDocx) {
    if (bytes && bytes.length >= 2) {
      if (bytes[0] !== 0x50 || bytes[1] !== 0x4b) {
        return {
          valid: false,
          error: "Invalid DOCX archive header. Ensure you uploaded a real .docx file (not legacy .doc).",
        };
      }
    }
    return { valid: true, fileType: "docx" };
  }

  if (isTxt) {
    return { valid: true, fileType: "txt" };
  }

  return {
    valid: false,
    error: "Unsupported file type. Please upload a PDF (.pdf), Word (.docx), or plain text (.txt) resume.",
  };
}

export async function extractRawTextFromBuffer(
  buffer: Buffer,
  fileType: "pdf" | "docx" | "txt"
): Promise<string> {
  if (fileType === "txt") {
    return buffer.toString("utf-8").replace(/\0/g, "").trim();
  }

  if (fileType === "docx") {
    const mammoth = await import("mammoth");
    const result = await mammoth.extractRawText({ buffer });
    return (result.value || "").trim();
  }

  // PDF parsing via unpdf
  const unpdf = await import("unpdf");
  const result = await unpdf.extractText(new Uint8Array(buffer), { mergePages: true });
  const text = Array.isArray(result.text) ? result.text.join("\n") : result.text;
  return (text || "").trim();
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function hasSkillMention(text: string, skill: string): boolean {
  const escaped = escapeRegExp(skill);
  const regex = new RegExp(`(^|[^A-Za-z0-9])${escaped}($|[^A-Za-z0-9])`, "i");
  return regex.test(text);
}

function extractEmailField(text: string): ExtractedField<string> {
  const match = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  if (!match) {
    return { value: "", confidence: "low", uncertain: true };
  }
  return {
    value: match[0].toLowerCase(),
    confidence: "high",
    evidence: `Matched email pattern: ${match[0]}`,
    uncertain: false,
  };
}

function extractNameField(lines: string[], email: string): ExtractedField<string> {
  for (const rawLine of lines.slice(0, 6)) {
    const line = rawLine.replace(/\|.*$/, "").trim();
    if (!line || line.length < 3 || line.length > 52) continue;
    if (line.includes("@") || /https?:\/\//i.test(line) || /\d{5,}/.test(line)) continue;
    if (/^(resume|curriculum vitae|cv|profile|summary)$/i.test(line)) continue;

    const words = line.split(/\s+/).filter(Boolean);
    if (words.length >= 2 && words.length <= 4 && words.every((w) => /^[A-Za-z.'-]+$/.test(w))) {
      return {
        value: line,
        confidence: "medium",
        evidence: `First header line candidate: "${line}"`,
        uncertain: true,
      };
    }
  }

  if (email) {
    const prefix = email.split("@")[0].replace(/[._-]+/g, " ").trim();
    if (prefix.length >= 3) {
      return {
        value: "",
        confidence: "low",
        evidence: `No clear name line detected near top of resume.`,
        uncertain: true,
      };
    }
  }

  return { value: "", confidence: "low", uncertain: true };
}

function extractEducationFields(lines: string[], fullText: string): {
  university: ExtractedField<string>;
  graduationYear: ExtractedField<string>;
  educationSummary: ExtractedField<string>;
} {
  const eduKeywords =
    /(university|institute of technology|iit|nit|iiit|bits|college|school of|academy|polytechnic|b\.tech|m\.tech|b\.e\.|b\.sc|m\.sc|bca|mca|bachelor|master)/i;

  const matchedLines = lines.filter((l) => eduKeywords.test(l));
  const bestLine = matchedLines[0] ?? "";

  let university = "";
  const uniMatch = fullText.match(
    /\b((?:Indian Institute of Technology|IIT|NIT|IIIT|BITS|Delhi Technological University|DTU|NSUT|VIT|SRM|Manipal|Anna University|University of [A-Za-z]+|[A-Z][A-Za-z\s&]+(?:University|Institute of Technology|College of Engineering))(?:\s+[A-Za-z]+){0,2})/
  );
  if (uniMatch) {
    university = uniMatch[1].trim();
  } else if (bestLine) {
    university = bestLine.slice(0, 80);
  }

  const gradYearSource = matchedLines.join(" ") || fullText.slice(0, 1200);
  const yearMatches = gradYearSource.match(/\b(201[5-9]|202[0-9]|203[0-2])\b/g);
  const graduationYear = yearMatches ? yearMatches[yearMatches.length - 1] : "";

  return {
    university: {
      value: university,
      confidence: university ? "medium" : "low",
      evidence: bestLine || undefined,
      uncertain: !university || Boolean(university && !uniMatch),
    },
    graduationYear: {
      value: graduationYear,
      confidence: graduationYear ? "medium" : "low",
      evidence: graduationYear ? `Found year ${graduationYear} near education text` : undefined,
      uncertain: true,
    },
    educationSummary: {
      value: matchedLines.slice(0, 2).join(" | "),
      confidence: matchedLines.length > 0 ? "medium" : "low",
      evidence: matchedLines[0],
      uncertain: matchedLines.length === 0,
    },
  };
}

function extractSkillsAndTech(fullText: string): {
  skills: ExtractedField<string[]>;
  technologies: ExtractedField<string[]>;
} {
  const foundSkills: string[] = [];
  const foundTech: string[] = [];

  for (const skill of KNOWN_SKILLS_CATALOG) {
    // Use boundary matching that works with C++, Next.js, Node.js without false C/Go substrings
    if (hasSkillMention(fullText, skill)) {
      foundSkills.push(skill);
      if (TECH_SET.has(skill)) {
        foundTech.push(skill);
      }
    }
  }

  return {
    skills: {
      value: foundSkills,
      confidence: foundSkills.length >= 3 ? "high" : foundSkills.length > 0 ? "medium" : "low",
      evidence:
        foundSkills.length > 0
          ? `Matched ${foundSkills.length} technical/product keywords directly in resume text.`
          : undefined,
      uncertain: foundSkills.length === 0,
    },
    technologies: {
      value: foundTech,
      confidence: foundTech.length >= 2 ? "high" : foundTech.length > 0 ? "medium" : "low",
      uncertain: foundTech.length === 0,
    },
  };
}

function extractExperienceAndCompanies(lines: string[]): {
  previousCompanies: ExtractedField<string[]>;
  experienceEntries: ExtractedField<ExperienceEntry[]>;
} {
  const expHeaderIdx = lines.findIndex((l) =>
    /^(experience|work experience|employment|internships?|career history)\s*:?$/i.test(
      l.trim()
    )
  );

  const companies = new Set<string>();
  const entries: ExperienceEntry[] = [];

  const searchSlice =
    expHeaderIdx >= 0 ? lines.slice(expHeaderIdx + 1, expHeaderIdx + 24) : lines;

  for (const line of searchSlice) {
    if (
      expHeaderIdx >= 0 &&
      /^(projects?|education|skills|achievements|publications|certifications)\s*:?$/i.test(
        line.trim()
      )
    ) {
      break;
    }

    // Pattern like "Software Engineer Intern at Acme Corp" or "Acme Labs | Full-Stack Intern (2024)"
    const atMatch = line.match(
      /^([A-Za-z0-9\s/&.-]{2,45})\s+(?:at|@|-|\|)\s+([A-Z][A-Za-z0-9\s&.,-]{2,45})/
    );
    if (atMatch) {
      const partA = atMatch[1].trim();
      const partB = atMatch[2].replace(/\(.*$/, "").trim();
      const roleLooksFirst = /(engineer|developer|intern|lead|manager|analyst|designer|researcher)/i.test(
        partA
      );
      const role = roleLooksFirst ? partA : partB;
      const company = roleLooksFirst ? partB : partA;

      if (company.length >= 2 && company.length <= 45 && !/\d{4}/.test(company)) {
        companies.add(company);
        entries.push({
          company,
          role,
          summary: line,
        });
      }
    }
  }

  const companyList = Array.from(companies).slice(0, 8);
  return {
    previousCompanies: {
      value: companyList,
      confidence: companyList.length > 0 ? "medium" : "low",
      evidence:
        companyList.length > 0
          ? `Detected candidate organization lines: ${companyList.join(", ")}`
          : undefined,
      uncertain: true,
    },
    experienceEntries: {
      value: entries.slice(0, 6),
      confidence: entries.length > 0 ? "medium" : "low",
      uncertain: true,
    },
  };
}

function extractProjects(lines: string[]): ExtractedField<ProjectEntry[]> {
  const projIdx = lines.findIndex((l) =>
    /^(projects?|selected projects|key projects)\s*:?$/i.test(l.trim())
  );
  if (projIdx < 0) {
    return { value: [], confidence: "low", uncertain: true };
  }

  const projects: ProjectEntry[] = [];
  for (let i = projIdx + 1; i < Math.min(lines.length, projIdx + 18); i += 1) {
    const line = lines[i].trim();
    if (!line) continue;
    if (
      /^(education|skills|experience|achievements|certifications)\s*:?$/i.test(
        line
      )
    ) {
      break;
    }

    if (line.length >= 4 && line.length <= 180 && !line.startsWith("-") && !line.startsWith("•")) {
      const [rawTitle, ...rest] = line.split(/[:|—-]/);
      const title = rawTitle.trim();
      if (title.length >= 3 && title.length <= 50) {
        const nextDesc = rest.join(" ").trim() || (lines[i + 1]?.trim() ?? "");
        const matchedTech = KNOWN_SKILLS_CATALOG.filter((s) =>
          hasSkillMention(`${line} ${nextDesc}`, s)
        ).slice(0, 5);
        projects.push({
          name: title,
          description: nextDesc.slice(0, 220),
          technologies: matchedTech,
        });
      }
    }
    if (projects.length >= 4) break;
  }

  return {
    value: projects,
    confidence: projects.length > 0 ? "medium" : "low",
    uncertain: true,
  };
}

export function parseResumeTextToProfile(
  rawText: string,
  meta: {
    fileName: string;
    fileType: "pdf" | "docx" | "txt";
    fileSizeBytes: number;
  }
): ParsedResumeResult {
  const cleaned = rawText.replace(/\r\n/g, "\n").trim();
  const lines = cleaned
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const warnings: string[] = [];
  if (cleaned.length < 60) {
    warnings.push(
      "Very little extractable text was found. If this is a scanned or image-based PDF, please paste or enter your details manually."
    );
  }

  const email = extractEmailField(cleaned);
  const fullName = extractNameField(lines, email.value);
  const edu = extractEducationFields(lines, cleaned);
  const skillData = extractSkillsAndTech(cleaned);
  const expData = extractExperienceAndCompanies(lines);
  const projects = extractProjects(lines);

  if (fullName.uncertain) {
    warnings.push("Please verify your full name before saving.");
  }
  if (!email.value) {
    warnings.push("No email address was detected in the uploaded resume.");
  }
  if (edu.university.uncertain) {
    warnings.push("University / graduation year could not be confirmed with high certainty; please review.");
  }
  if (expData.previousCompanies.value.length === 0) {
    warnings.push("Past companies were not automatically isolated; add them manually if applicable.");
  }

  return {
    fileName: meta.fileName,
    fileType: meta.fileType,
    fileSizeBytes: meta.fileSizeBytes,
    charCount: cleaned.length,
    rawTextPreview: cleaned.slice(0, 1200),
    fullName,
    email,
    university: edu.university,
    graduationYear: edu.graduationYear,
    educationSummary: edu.educationSummary,
    skills: skillData.skills,
    technologies: skillData.technologies,
    previousCompanies: expData.previousCompanies,
    experienceEntries: expData.experienceEntries,
    projects,
    warnings,
  };
}
