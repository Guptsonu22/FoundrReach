import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Users } from "lucide-react";
import { BrandLogo } from "@/components/layout/brand-logo";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { TagInput } from "@/components/ui/tag-input";
import { FounderCard } from "@/features/founders/founder-card";
import { SEED_FOUNDERS, SEED_STARTUPS } from "@/data";
import type { FounderMatchResult } from "@/types";

describe("UI Components & End-to-End Interactions", () => {
  it("renders BrandLogo and EmptyState cleanly", () => {
    render(
      <div>
        <BrandLogo size="md" subtitle="Indian Startup Outreach" />
        <EmptyState
          icon={Users}
          title="No matches"
          description="Try updating filters."
        />
      </div>
    );

    expect(screen.getByText("FoundrReach")).toBeInTheDocument();
    expect(screen.getByText("Indian Startup Outreach")).toBeInTheDocument();
    expect(screen.getByText("No matches")).toBeInTheDocument();
  });

  it("opens and confirms ConfirmDialog cleanly", () => {
    const onConfirm = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <ConfirmDialog
        open={true}
        onOpenChange={onOpenChange}
        title="Delete draft?"
        description="Confirm removal."
        confirmLabel="Remove"
        onConfirm={onConfirm}
      />
    );

    expect(screen.getByText("Delete draft?")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("adds and removes tags via TagInput", () => {
    const onChange = vi.fn();
    render(
      <TagInput
        values={["TypeScript"]}
        onChange={onChange}
        placeholder="Add skill"
      />
    );

    const input = screen.getByPlaceholderText("Add skill");
    fireEvent.change(input, { target: { value: "Next.js" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onChange).toHaveBeenCalledWith(["TypeScript", "Next.js"]);

    const removeBtn = screen.getByLabelText("Remove TypeScript");
    fireEvent.click(removeBtn);
    expect(onChange).toHaveBeenCalledWith([]);
  });

  it("renders FounderCard with honest contact availability and triggers Save action", () => {
    const founder = SEED_FOUNDERS.find((f) => f.id === "fnd_vivek_raghavan")!;
    const startup = SEED_STARTUPS.find((s) => s.id === founder.startupId)!;
    const onToggleSave = vi.fn();

    const match: FounderMatchResult = {
      founder,
      startup,
      score: {
        overall: 82,
        semantic: 78,
        skills: 85,
        industryInterest: 90,
        locationCareer: 80,
      },
      explanation: {
        whyRelevant: "Relevant AI match.",
        overlappingSkills: ["Python", "LLMs"],
        overlappingInterests: ["Artificial Intelligence"],
        matchedCharacteristics: ["Location match: Bengaluru"],
        supportingEvidence: ["Matched Python and LLMs."],
      },
      engineUsed: "tfidf-cosine-fallback",
      computedAt: new Date().toISOString(),
    };

    render(<FounderCard match={match} onToggleSave={onToggleSave} />);

    expect(screen.getByText("Dr. Vivek Raghavan")).toBeInTheDocument();
    expect(screen.getByText("82% match")).toBeInTheDocument();
    expect(
      screen.getByText("Personal founder email unavailable")
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Save founder" }));
    expect(onToggleSave).toHaveBeenCalledTimes(1);
  });
});
