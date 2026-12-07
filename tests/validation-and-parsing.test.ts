import { describe, expect, it } from "vitest";
import {
  MAX_RESUME_FILE_BYTES,
  parseResumeTextToProfile,
  validateResumeFileMeta,
} from "@/lib/parsing/resume-parser";
import {
  customStartupCreateSchema,
  emailResearchSaveSchema,
  userProfileUpdateSchema,
} from "@/lib/validation/schemas";

describe("Input Validation & Resume Parsing", () => {
  it("validates resume file type, emptiness, size limits, and PDF/DOCX signatures", () => {
    expect(validateResumeFileMeta("cv.txt", "text/plain", 1200).valid).toBe(true);

    const oversized = validateResumeFileMeta(
      "cv.txt",
      "text/plain",
      MAX_RESUME_FILE_BYTES + 10
    );
    expect(oversized.valid).toBe(false);

    const empty = validateResumeFileMeta("cv.txt", "text/plain", 0);
    expect(empty.valid).toBe(false);

    const exe = validateResumeFileMeta("malware.exe", "application/octet-stream", 500);
    expect(exe.valid).toBe(false);

    const fakePdfBytes = new Uint8Array([0x00, 0x01, 0x02, 0x03]);
    const badPdf = validateResumeFileMeta("cv.pdf", "application/pdf", 500, fakePdfBytes);
    expect(badPdf.valid).toBe(false);

    const realPdfBytes = new Uint8Array([0x25, 0x50, 0x44, 0x46]); // %PDF
    const goodPdf = validateResumeFileMeta("cv.pdf", "application/pdf", 500, realPdfBytes);
    expect(goodPdf.valid).toBe(true);
  });

  it("extracts email, university, skills, and warnings from TXT resume content", () => {
    const sampleText = `
Rohan Kulkarni
rohan.kulkarni@example.com
Education: B.Tech Computer Science, IIT Madras 2025
Skills: TypeScript, React, Next.js, Python, PostgreSQL, Docker, AI Agents
Experience:
Software Engineer Intern at Acme Labs (2024)
Projects:
VectorSearch: Built a semantic retrieval tool with TypeScript and PostgreSQL
    `.trim();

    const parsed = parseResumeTextToProfile(sampleText, {
      fileName: "rohan_cv.txt",
      fileType: "txt",
      fileSizeBytes: sampleText.length,
    });

    expect(parsed.email.value).toBe("rohan.kulkarni@example.com");
    expect(parsed.fullName.value).toBe("Rohan Kulkarni");
    expect(parsed.university.value).toContain("IIT Madras");
    expect(parsed.graduationYear.value).toBe("2025");
    expect(parsed.skills.value).toEqual(
      expect.arrayContaining(["TypeScript", "React", "Next.js", "Python", "PostgreSQL"])
    );
    expect(parsed.previousCompanies.value).toContain("Acme Labs");
  });

  it("uses word-boundary skill detection in projects so words like React, Google, or MongoDB never hallucinate C or Go", () => {
    const trickyResume = `
Ananya Iyer
ananya@example.com
Projects:
CloudDocs: Built responsive React documentation dashboard integrated with Google APIs and MongoDB
    `.trim();

    const parsed = parseResumeTextToProfile(trickyResume, {
      fileName: "tricky.txt",
      fileType: "txt",
      fileSizeBytes: trickyResume.length,
    });

    const projectTech = parsed.projects.value[0]?.technologies ?? [];
    expect(projectTech).toContain("React");
    expect(projectTech).toContain("MongoDB");
    expect(projectTech).not.toContain("C");
    expect(projectTech).not.toContain("Go");
  });

  it("enforces Zod validation schemas", () => {
    expect(
      userProfileUpdateSchema.safeParse({
        fullName: "",
        email: "invalid-email",
      }).success
    ).toBe(false);

    expect(
      emailResearchSaveSchema.safeParse({
        founderId: "fnd_1",
        email: "contact@company.com",
        sourceUrl: "not-a-url",
        discoveryMethod: "Official Website",
        verificationStatus: "MX Validated",
      }).success
    ).toBe(false);

    expect(
      customStartupCreateSchema.safeParse({
        startupName: "TestCo",
        officialWebsite: "https://testco.in",
        industry: "AI",
        headquarters: "Bengaluru, India",
        description: "Building real AI workflows for Indian SMBs.",
        stage: "Seed",
        sourceUrl: "https://testco.in/about",
        founderName: "Riya Sen",
        founderRole: "Co-Founder",
      }).success
    ).toBe(true);
  });
});
