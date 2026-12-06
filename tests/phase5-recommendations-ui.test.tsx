import React from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { DEFAULT_APP_SETTINGS, SEED_FOUNDERS, SEED_STARTUPS } from "@/data";
import type { AppSettings, FounderMatchResult, OutreachRecord } from "@/types";

const mockState: {
  loading: boolean;
  error: string | null;
  mode: "demo" | "supabase";
  matchingLoading: boolean;
  matches: FounderMatchResult[];
  matchEngineUsed: "all-MiniLM-L6-v2" | "tfidf-cosine-fallback" | null;
  settings: AppSettings;
  outreach: OutreachRecord[];
  emailSafety: {
    smtpConfigured: boolean;
    testEmailToConfigured: boolean;
    maskedTestEmailTo: string | null;
    allowSimulatedDemoOutbox: boolean;
  };
  runMatching: ReturnType<typeof vi.fn>;
  updateSettings: ReturnType<typeof vi.fn>;
  refreshAll: ReturnType<typeof vi.fn>;
  upsertOutreach: ReturnType<typeof vi.fn>;
  deleteOutreach: ReturnType<typeof vi.fn>;
  resetDemoWorkspace: ReturnType<typeof vi.fn>;
} = {
  loading: false,
  error: null,
  mode: "demo",
  matchingLoading: false,
  matches: [],
  matchEngineUsed: "all-MiniLM-L6-v2",
  settings: DEFAULT_APP_SETTINGS,
  outreach: [],
  emailSafety: {
    smtpConfigured: false,
    testEmailToConfigured: false,
    maskedTestEmailTo: null,
    allowSimulatedDemoOutbox: true,
  },
  runMatching: vi.fn(),
  updateSettings: vi.fn(),
  refreshAll: vi.fn(),
  upsertOutreach: vi.fn(),
  deleteOutreach: vi.fn(),
  resetDemoWorkspace: vi.fn(),
};

vi.mock("@/hooks/use-foundrreach", () => ({
  useFoundrReach: () => mockState,
}));

import RecommendationsPage from "@/app/(app)/recommendations/page";
import SettingsPage from "@/app/(app)/settings/page";

beforeAll(() => {
  if (!globalThis.ResizeObserver) {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
  if (!HTMLElement.prototype.hasPointerCapture) {
    HTMLElement.prototype.hasPointerCapture = () => false;
  }
  if (!HTMLElement.prototype.releasePointerCapture) {
    HTMLElement.prototype.releasePointerCapture = () => {};
  }
  if (!HTMLElement.prototype.scrollIntoView) {
    HTMLElement.prototype.scrollIntoView = () => {};
  }
});

beforeEach(() => {
  const composio = SEED_STARTUPS.find((s) => s.id === "st_composio")!;
  const agnikul = SEED_STARTUPS.find((s) => s.id === "st_agnikul")!;
  const fSoham = SEED_FOUNDERS.find((f) => f.id === "fnd_soham_ganatra")!;
  const fSrinath = SEED_FOUNDERS.find((f) => f.id === "fnd_srinath_ravichandran")!;

  mockState.loading = false;
  mockState.error = null;
  mockState.matchingLoading = false;
  mockState.matchEngineUsed = "all-MiniLM-L6-v2";
  mockState.settings = { ...DEFAULT_APP_SETTINGS };
  mockState.outreach = [];
  mockState.matches = [
    {
      founder: fSoham,
      startup: composio,
      score: {
        overall: 86,
        semantic: 82,
        skills: 95,
        industryInterest: 90,
        locationCareer: 80,
        compatibilityCategory: "Strong Match",
      },
      explanation: {
        whyRelevant: "Strong overlap across TypeScript agent tooling and Bengaluru hub.",
        overlappingSkills: ["TypeScript", "Python"],
        overlappingInterests: ["AI Agents", "Developer Infrastructure"],
        matchedCharacteristics: ["Location match: Bengaluru", "Stage match: Series A"],
        supportingEvidence: [
          "Score breakdown (all-MiniLM-L6-v2): 82% semantic (50%) + 95% skills (25%) + 90% industry/interest (15%) + 80% location/career (10%) = 86% overall.",
        ],
      },
      engineUsed: "all-MiniLM-L6-v2",
      computedAt: "2026-12-06T00:00:00.000Z",
    },
    {
      founder: fSrinath,
      startup: agnikul,
      score: {
        overall: 18,
        semantic: 20,
        skills: 0,
        industryInterest: 30,
        locationCareer: 35,
        compatibilityCategory: "Low Compatibility",
      },
      explanation: {
        whyRelevant: "Moderate aerospace alignment without overlapping software stack.",
        overlappingSkills: [],
        overlappingInterests: [],
        matchedCharacteristics: [],
        supportingEvidence: [
          "Score breakdown (all-MiniLM-L6-v2): 20% semantic (50%) + 0% skills (25%) = 18% overall.",
        ],
      },
      engineUsed: "all-MiniLM-L6-v2",
      computedAt: "2026-12-06T00:00:00.000Z",
    },
  ];
  mockState.runMatching = vi.fn().mockResolvedValue(undefined);
  mockState.updateSettings = vi.fn().mockResolvedValue(true);
  mockState.refreshAll = vi.fn().mockResolvedValue(undefined);
  mockState.upsertOutreach = vi.fn().mockResolvedValue({});
  mockState.deleteOutreach = vi.fn().mockResolvedValue(true);
});

afterEach(() => {
  cleanup();
});

describe("Phase 5 UI: Ranked Recommendations & Configurable Matching Weights", () => {
  it("displays all 6 required match fields, supports weight configuration, filtering, empty and error states", async () => {
    // Error retry check
    mockState.error = "Matching backend offline";
    const { rerender } = render(<RecommendationsPage />);
    expect(screen.getByText("Unable to load ranked matches")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Retry/i }));
    expect(mockState.refreshAll).toHaveBeenCalledTimes(1);

    mockState.error = null;
    rerender(<RecommendationsPage />);

    // 1. Match percentage
    expect(screen.getByText("86%")).toBeInTheDocument();
    expect(screen.getByText("18%")).toBeInTheDocument();
    // 2. Compatibility category
    expect(screen.getByText("Strong Match")).toBeInTheDocument();
    expect(screen.getByText("Low Compatibility")).toBeInTheDocument();
    // 3. Matching skills (and honest empty note when none)
    expect(screen.getByText("TypeScript")).toBeInTheDocument();
    expect(screen.getByText("Python")).toBeInTheDocument();
    expect(screen.getByText("No direct skill overlap verified yet")).toBeInTheDocument();
    // 4. Relevant startup information + link
    expect(screen.getByRole("link", { name: "Composio" })).toHaveAttribute(
      "href",
      "/startups/st_composio"
    );
    expect(screen.getByText(SEED_STARTUPS[1].description)).toBeInTheDocument();
    // 5. Shared interests
    expect(screen.getByText("AI Agents")).toBeInTheDocument();
    expect(screen.getByText("Developer Infrastructure")).toBeInTheDocument();
    expect(screen.getByText("No direct shared interests verified yet")).toBeInTheDocument();
    // 6. Explanation for the score
    expect(
      screen.getByText(/Strong overlap across TypeScript agent tooling/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/82% semantic \(50%\) \+ 95% skills \(25%\)/i)
    ).toBeInTheDocument();

    // Filter by compatibility category
    fireEvent.click(screen.getByLabelText("Filter by compatibility category"));
    fireEvent.click(screen.getByRole("option", { name: "Strong Match (75%+)" }));
    expect(screen.getByText("Soham Ganatra")).toBeInTheDocument();
    expect(screen.queryByText("Srinath Ravichandran")).not.toBeInTheDocument();

    // Narrow search to zero -> EmptyState
    fireEvent.change(screen.getByLabelText("Search recommendations"), {
      target: { value: "no-match-xyz" },
    });
    expect(screen.getByText("No matching founders found")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Clear filters/i }));

    // Configure weights inline
    fireEvent.click(screen.getByRole("button", { name: /Configure Weights/i }));
    fireEvent.change(screen.getByLabelText("Technical Skills"), {
      target: { value: "0.4" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Save Weights & Re-rank/i }));
    await waitFor(() => {
      expect(mockState.updateSettings).toHaveBeenCalledWith(
        expect.objectContaining({
          matchingWeights: expect.objectContaining({ skills: 0.4 }),
        })
      );
    });
  });

  it("allows editing, zero-warning validation, and resetting default weights on SettingsPage", async () => {
    render(<SettingsPage />);

    // Set all weights to 0 to trigger alert warning
    fireEvent.change(screen.getByLabelText("Semantic Similarity"), { target: { value: "0" } });
    fireEvent.change(screen.getByLabelText("Skill Overlap"), { target: { value: "0" } });
    fireEvent.change(screen.getByLabelText("Industry & Interests"), { target: { value: "0" } });
    fireEvent.change(screen.getByLabelText("Location & Career Fit"), { target: { value: "0" } });

    expect(screen.getByRole("alert")).toHaveTextContent(
      /fall back to default 50\/25\/15\/10 scoring weights/i
    );

    // Reset default weights restores 0.5 / 0.25 / 0.15 / 0.10
    fireEvent.click(screen.getByRole("button", { name: /Reset Default Weights/i }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Semantic Similarity")).toHaveValue(0.5);

    fireEvent.click(screen.getByRole("button", { name: /Save Settings/i }));
    await waitFor(() => {
      expect(mockState.updateSettings).toHaveBeenCalledTimes(1);
    });
  });
});
