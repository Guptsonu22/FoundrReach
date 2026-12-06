import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { TagInput } from "@/components/ui/tag-input";
import { FounderCard } from "@/features/founders/founder-card";
import { SEED_FOUNDERS, SEED_STARTUPS } from "@/data";
import type { FounderMatchResult } from "@/types";

describe("UI Components & End-to-End Interactions", () => {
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
