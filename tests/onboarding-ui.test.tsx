import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { SAMPLE_DEMO_PROFILE } from "@/data";
import { ProfileCompletionCard } from "@/features/profile/profile-completion-card";
import { ProfileEditor } from "@/features/profile/profile-editor";
import { ResumeConfirmationPanel } from "@/features/profile/resume-confirmation-panel";
import { computeProfileCompletion } from "@/lib/validation/profile-completion";
import type { ParsedResumeResult, UserProfile } from "@/types";

afterEach(() => {
  cleanup();
});

const EMPTY_PROFILE: UserProfile = {
  id: "prof_empty",
  userId: "user_empty",
  fullName: "",
  email: "",
  headline: "",
  education: [],
  university: "",
  graduationYear: "",
  yearsOfExperience: 0,
  experience: [],
  previousCompanies: [],
  skills: [],
  technologies: [],
  projects: [],
  preferredRoles: [],
  preferredLocations: [],
  preferredStages: [],
  interests: [],
  careerGoals: "",
  resumeFileName: null,
  resumeParsedAt: null,
  updatedAt: "2026-12-06T00:00:00.000Z",
};

const SAMPLE_PARSED_RESUME: ParsedResumeResult = {
  fileName: "ananya-resume.pdf",
  fileType: "pdf",
  fileSizeBytes: 18420,
  charCount: 84,
  rawTextPreview:
    "Ananya Verma\nananya@example.com\nNIT Trichy 2025\nSkills: TypeScript, React, Python",
  fullName: { value: "Ananya Verma", confidence: "high", uncertain: false },
  email: { value: "ananya@example.com", confidence: "high", uncertain: false },
  university: { value: "", confidence: "low", uncertain: true },
  graduationYear: { value: "2025", confidence: "high", uncertain: false },
  educationSummary: { value: "B.Tech CSE", confidence: "medium", uncertain: false },
  skills: {
    value: ["TypeScript", "React", "Python"],
    confidence: "high",
    uncertain: false,
  },
  technologies: {
    value: ["TypeScript", "React", "Python"],
    confidence: "high",
    uncertain: false,
  },
  previousCompanies: { value: ["Acme Labs"], confidence: "high", uncertain: false },
  experienceEntries: {
    value: [
      {
        company: "Acme Labs",
        role: "Engineering Intern",
        duration: "2024",
        summary: "Built React components.",
      },
    ],
    confidence: "high",
    uncertain: false,
  },
  projects: {
    value: [
      {
        name: "EvalKit",
        description: "Prompt benchmark CLI.",
        technologies: ["Python"],
      },
    ],
    confidence: "high",
    uncertain: false,
  },
  warnings: ["University/institute name could not be isolated cleanly."],
};

describe("Phase 3 UI: Profile Completion, Confirmation Screen & Profile Editor", () => {
  it("computes completion percentages accurately for empty vs complete profiles", () => {
    const emptySummary = computeProfileCompletion(EMPTY_PROFILE);
    expect(emptySummary.percentage).toBe(0);
    expect(emptySummary.completedCount).toBe(0);
    expect(emptySummary.totalCount).toBe(8);

    const { rerender } = render(<ProfileCompletionCard profile={EMPTY_PROFILE} />);
    expect(screen.getByText("0%")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "0");

    const fullSummary = computeProfileCompletion(SAMPLE_DEMO_PROFILE);
    expect(fullSummary.percentage).toBe(100);
    expect(fullSummary.completedCount).toBe(8);

    rerender(<ProfileCompletionCard profile={SAMPLE_DEMO_PROFILE} />);
    expect(screen.getByText("100%")).toBeInTheDocument();
    expect(
      screen.getByText("8 of 8 background sections completed")
    ).toBeInTheDocument();
  });

  it("lets users inspect, edit, confirm, or discard extracted resume fields before saving", () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();

    render(
      <ResumeConfirmationPanel
        parsed={SAMPLE_PARSED_RESUME}
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    );

    expect(
      screen.getByText("Review Extracted Details from ananya-resume.pdf")
    ).toBeInTheDocument();
    expect(
      screen.getByText("University/institute name could not be isolated cleanly.")
    ).toBeInTheDocument();

    // Toggle raw text inspection
    fireEvent.click(screen.getByRole("button", { name: /Inspect Extracted Text/i }));
    expect(screen.getByText(/NIT Trichy 2025/i)).toBeInTheDocument();

    // Correct missing university & update full name before confirming
    const uniInput = screen.getByLabelText("University / Institution");
    fireEvent.change(uniInput, { target: { value: "NIT Trichy" } });
    const nameInput = screen.getByLabelText("Extracted Full Name");
    fireEvent.change(nameInput, { target: { value: "Ananya R. Verma" } });

    fireEvent.click(
      screen.getByRole("button", { name: /Confirm & Apply to Profile/i })
    );

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onConfirm.mock.calls[0][0]).toMatchObject({
      fileName: "ananya-resume.pdf",
      fullName: "Ananya R. Verma",
      email: "ananya@example.com",
      university: "NIT Trichy",
      graduationYear: "2025",
    });

    fireEvent.click(screen.getByRole("button", { name: /Discard Extraction/i }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("validates required fields and saves preferred roles, cities, and work experience in ProfileEditor", async () => {
    const onSave = vi.fn().mockResolvedValue(true);
    render(
      <ProfileEditor
        initialProfile={EMPTY_PROFILE}
        onSave={onSave}
        showResumeUploader={false}
      />
    );

    // Submitting without name triggers client validation
    fireEvent.click(
      screen.getByRole("button", { name: /Save Profile & Rank Founders/i })
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Full name is required.");
    expect(onSave).not.toHaveBeenCalled();

    // Fill identity
    fireEvent.change(screen.getByLabelText("Full Name *"), {
      target: { value: "Vikram Patel" },
    });
    fireEvent.change(screen.getByLabelText("Email Address *"), {
      target: { value: "vikram@example.com" },
    });

    // Select preferred job role & city pills
    const roleBtn = screen.getByRole("button", { name: "Founding Engineer" });
    fireEvent.click(roleBtn);
    expect(roleBtn).toHaveAttribute("aria-pressed", "true");

    const cityBtn = screen.getByRole("button", { name: "Bengaluru" });
    fireEvent.click(cityBtn);
    expect(cityBtn).toHaveAttribute("aria-pressed", "true");

    // Add work experience row
    fireEvent.click(screen.getByRole("button", { name: /Add experience/i }));
    fireEvent.change(screen.getByPlaceholderText("Role (e.g. Software Intern)"), {
      target: { value: "Backend Intern" },
    });
    fireEvent.change(screen.getByPlaceholderText("Company"), {
      target: { value: "Razorpay" },
    });

    fireEvent.click(
      screen.getByRole("button", { name: /Save Profile & Rank Founders/i })
    );

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledTimes(1);
    });

    const saved = onSave.mock.calls[0][0] as UserProfile;
    expect(saved.fullName).toBe("Vikram Patel");
    expect(saved.preferredRoles).toContain("Founding Engineer");
    expect(saved.preferredLocations).toContain("Bengaluru");
    expect(saved.experience).toEqual([
      {
        company: "Razorpay",
        role: "Backend Intern",
        duration: "",
        summary: "",
      },
    ]);
    expect(saved.previousCompanies).toContain("Razorpay");
  });
});
