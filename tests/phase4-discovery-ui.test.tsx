import React from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { SEED_FOUNDERS, SEED_STARTUPS } from "@/data";
import { FounderCard } from "@/features/founders/founder-card";
import type { FounderMatchResult, FounderRecord, OutreachRecord, StartupRecord } from "@/types";

const mockUseParams = vi.fn<() => Record<string, string>>(() => ({ id: "st_composio" }));
const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
  useParams: () => mockUseParams(),
  useRouter: () => ({ push: mockPush }),
}));

const mockState: {
  loading: boolean;
  error: string | null;
  startups: StartupRecord[];
  founders: FounderRecord[];
  matches: FounderMatchResult[];
  outreach: OutreachRecord[];
  refreshAll: ReturnType<typeof vi.fn>;
  upsertOutreach: ReturnType<typeof vi.fn>;
  deleteOutreach: ReturnType<typeof vi.fn>;
  addCustomStartup: ReturnType<typeof vi.fn>;
  deleteCustomStartup: ReturnType<typeof vi.fn>;
  saveEmailResearch: ReturnType<typeof vi.fn>;
} = {
  loading: false,
  error: null,
  startups: [],
  founders: [],
  matches: [],
  outreach: [],
  refreshAll: vi.fn(),
  upsertOutreach: vi.fn(),
  deleteOutreach: vi.fn(),
  addCustomStartup: vi.fn(),
  deleteCustomStartup: vi.fn(),
  saveEmailResearch: vi.fn(),
};

vi.mock("@/hooks/use-foundrreach", () => ({
  useFoundrReach: () => mockState,
}));

import StartupsDiscoveryPage from "@/app/(app)/startups/page";
import StartupDetailPage from "@/app/(app)/startups/[id]/page";
import FoundersDirectoryPage from "@/app/(app)/founders/page";
import FounderDetailPage from "@/app/(app)/founders/[id]/page";

const SAMPLE_CUSTOM_STARTUP: StartupRecord = {
  id: "st_custom_999",
  slug: "custom-labs",
  name: "Custom Sparse Labs",
  officialWebsite: "https://customsparse.example.in",
  industry: "Developer Tools",
  subSector: "Testing",
  headquarters: "Pune, Maharashtra",
  indiaHub: "Pune",
  description: "User-added startup entry for Phase 4 verification tests.",
  stage: "Pre-Seed",
  fundingSummary: "User-sourced record (Pre-Seed).",
  technologies: ["Rust", "WebAssembly"],
  hiringRelevance: "Systems engineering.",
  careersUrl: null,
  publicContactEmail: null,
  sourceUrls: ["https://customsparse.example.in/about"],
  dataLastChecked: "2026-12-06",
  dataConfidence: "medium",
  verificationStatus: "Partially Verified",
  isSampleSeed: false,
  isDemoData: false,
};

const SAMPLE_CUSTOM_FOUNDER: FounderRecord = {
  id: "fnd_custom_999",
  startupId: "st_custom_999",
  fullName: "Nikhil Deshmukh",
  firstName: "Nikhil",
  role: "Founder & CEO",
  publicProfileUrl: null,
  profileAvailability: "Unavailable",
  educationSummary: null,
  priorCompanies: [],
  backgroundSummary: "",
  domainFocus: ["Rust"],
  publicEmail: null,
  emailAvailability: "Unavailable",
  emailVerificationStatus: "Unknown",
  emailDiscoveryMethod: "Unavailable",
  sourceUrls: ["https://customsparse.example.in/about"],
  dataLastChecked: "2026-12-06",
  dataConfidence: "medium",
  verificationStatus: "Partially Verified",
  isCustom: true,
  isDemoData: false,
};

function makeMatch(founder: FounderRecord, startup: StartupRecord, score = 80): FounderMatchResult {
  return {
    founder,
    startup,
    score: {
      overall: score,
      semantic: score,
      skills: score,
      industryInterest: score,
      locationCareer: score,
    },
    explanation: {
      whyRelevant: `Matched ${startup.name} (${startup.stage}) on ${startup.technologies.slice(0, 2).join(", ")}.`,
      overlappingSkills: startup.technologies.slice(0, 2),
      overlappingInterests: [startup.industry],
      matchedCharacteristics: [`Location: ${startup.indiaHub}`],
      supportingEvidence: [`Verified source: ${startup.sourceUrls[0]}`],
    },
    engineUsed: "tfidf-cosine-fallback",
    computedAt: "2026-12-06T00:00:00.000Z",
  };
}

beforeAll(() => {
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
  const sarvam = SEED_STARTUPS.find((s) => s.id === "st_sarvam_ai")!;
  const composio = SEED_STARTUPS.find((s) => s.id === "st_composio")!;
  const hasura = SEED_STARTUPS.find((s) => s.id === "st_hasura")!;
  const fVivek = SEED_FOUNDERS.find((f) => f.id === "fnd_vivek_raghavan")!;
  const fSoham = SEED_FOUNDERS.find((f) => f.id === "fnd_soham_ganatra")!;
  const fTanmai = SEED_FOUNDERS.find((f) => f.id === "fnd_tanmai_gopal")!;

  mockState.loading = false;
  mockState.error = null;
  mockState.startups = [sarvam, composio, hasura, SAMPLE_CUSTOM_STARTUP];
  mockState.founders = [fVivek, fSoham, fTanmai, SAMPLE_CUSTOM_FOUNDER];
  mockState.matches = [
    makeMatch(fSoham, composio, 91),
    makeMatch(fVivek, sarvam, 84),
    makeMatch(fTanmai, hasura, 79),
    makeMatch(SAMPLE_CUSTOM_FOUNDER, SAMPLE_CUSTOM_STARTUP, 70),
  ];
  mockState.outreach = [
    {
      id: "out_1",
      founderId: fSoham.id,
      startupId: composio.id,
      status: "Saved",
      notes: "",
      nextFollowUpDate: null,
      activeDraftId: null,
      timeline: [],
      createdAt: "2026-12-06T00:00:00.000Z",
      updatedAt: "2026-12-06T00:00:00.000Z",
    },
  ];
  mockState.refreshAll = vi.fn().mockResolvedValue(undefined);
  mockState.upsertOutreach = vi.fn().mockResolvedValue({});
  mockState.deleteOutreach = vi.fn().mockResolvedValue(true);
  mockState.addCustomStartup = vi.fn().mockResolvedValue(true);
  mockState.deleteCustomStartup = vi.fn().mockResolvedValue(true);
  mockState.saveEmailResearch = vi.fn().mockResolvedValue(true);
  mockPush.mockReset();
});

afterEach(() => {
  cleanup();
});

describe("Phase 4 UI: Startup & Founder Discovery, Detail Pages, Links, Provenance & States", () => {
  it("renders Startup Directory with search, industry, location, stage, tech filters, empty state, and error retry", async () => {
    // Error state check
    mockState.error = "Database connection offline";
    const { rerender } = render(<StartupsDiscoveryPage />);
    expect(screen.getByText("Unable to load startup directory")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Retry loading startups/i }));
    expect(mockState.refreshAll).toHaveBeenCalledTimes(1);

    // Loaded state check
    mockState.error = null;
    rerender(<StartupsDiscoveryPage />);

    expect(screen.getByText("Sarvam AI")).toBeInTheDocument();
    expect(screen.getByText("Composio")).toBeInTheDocument();
    expect(screen.getByText("Custom Sparse Labs")).toBeInTheDocument();

    // Links to startup detail pages exist
    const composioLink = screen.getByRole("link", { name: "Composio" });
    expect(composioLink).toHaveAttribute("href", "/startups/st_composio");

    // Stage filter (Series A -> only Composio)
    fireEvent.click(screen.getByLabelText("Filter startups by stage"));
    fireEvent.click(screen.getByRole("option", { name: "Series A" }));
    expect(screen.getByText("Composio")).toBeInTheDocument();
    expect(screen.queryByText("Sarvam AI")).not.toBeInTheDocument();

    // Clear filters brings back everything
    fireEvent.click(screen.getByRole("button", { name: /Clear filters/i }));
    expect(screen.getByText("Sarvam AI")).toBeInTheDocument();

    // Technology filter (Haskell -> only Hasura)
    fireEvent.click(screen.getByLabelText("Filter startups by technology"));
    fireEvent.click(screen.getByRole("option", { name: "Haskell" }));
    expect(screen.getByText("Hasura")).toBeInTheDocument();
    expect(screen.queryByText("Composio")).not.toBeInTheDocument();

    // Search narrowing to zero renders EmptyState
    fireEvent.change(screen.getByLabelText("Search startups"), {
      target: { value: "nonexistent-xyz" },
    });
    expect(screen.getByText("No startups match these filters")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Reset all filters/i }));
    expect(screen.getByText("Custom Sparse Labs")).toBeInTheDocument();

    // Custom startup deletion confirm dialog
    fireEvent.click(screen.getByLabelText("Delete Custom Sparse Labs"));
    expect(
      screen.getByText('Delete custom startup "Custom Sparse Labs"?')
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    await waitFor(() => {
      expect(mockState.deleteCustomStartup).toHaveBeenCalledWith("st_custom_999");
    });
  });

  it("renders Startup Detail Page with provenance, source links, bookmarking, custom delete, and missing state", async () => {
    mockUseParams.mockReturnValue({ id: "st_custom_999" });
    const { rerender } = render(<StartupDetailPage />);

    expect(
      screen.getByRole("heading", { name: "Custom Sparse Labs" })
    ).toBeInTheDocument();
    expect(screen.getAllByText("Partially Verified").length).toBeGreaterThanOrEqual(2);
    expect(
      screen.getByText("Public founder biography unavailable in verified sources.")
    ).toBeInTheDocument();
    expect(
      screen.getAllByText("customsparse.example.in/about").length
    ).toBeGreaterThanOrEqual(2);

    // Bookmark founder inside startup detail page
    fireEvent.click(screen.getByLabelText("Save Nikhil Deshmukh"));
    expect(mockState.upsertOutreach).toHaveBeenCalledWith({
      founderId: "fnd_custom_999",
      startupId: "st_custom_999",
      status: "Saved",
    });

    // Missing startup ID shows EmptyState
    mockUseParams.mockReturnValue({ id: "st_missing" });
    rerender(<StartupDetailPage />);
    expect(screen.getByText("Startup not found")).toBeInTheDocument();
  });

  it("renders Founder Directory filters including Saved/Email toggles, verification badges, and links", () => {
    render(<FoundersDirectoryPage />);

    expect(screen.getByText("Soham Ganatra")).toBeInTheDocument();
    expect(screen.getByText("Dr. Vivek Raghavan")).toBeInTheDocument();
    expect(screen.getAllByText("Official Bio").length).toBeGreaterThanOrEqual(1);

    // Toggle "Saved only" shows only Soham Ganatra
    fireEvent.click(screen.getByRole("button", { name: /Saved only/i }));
    expect(screen.getByText("Soham Ganatra")).toBeInTheDocument();
    expect(screen.queryByText("Dr. Vivek Raghavan")).not.toBeInTheDocument();

    // Clear and toggle "Public / researched email available"
    fireEvent.click(screen.getByRole("button", { name: /Clear filters/i }));
    fireEvent.click(
      screen.getByRole("button", { name: /Public \/ researched email available/i })
    );
    expect(screen.getByText("Soham Ganatra")).toBeInTheDocument();
    expect(screen.queryByText("Nikhil Deshmukh")).not.toBeInTheDocument();
  });

  it("renders FounderCard with Startup Detail link, public profile indicator, and honest empty bio on FounderDetailPage", () => {
    const matchWithBio = mockState.matches[0];
    const { rerender } = render(
      <FounderCard
        match={matchWithBio}
        outreachRecord={mockState.outreach[0]}
        onToggleSave={vi.fn()}
      />
    );

    expect(screen.getByRole("link", { name: "Composio" })).toHaveAttribute(
      "href",
      "/startups/st_composio"
    );
    expect(screen.getByRole("link", { name: "Official Bio" })).toHaveAttribute(
      "href",
      "https://composio.dev"
    );
    expect(screen.getByText("Verified Public Source")).toBeInTheDocument();

    mockUseParams.mockReturnValue({ id: "fnd_custom_999" });
    rerender(<FounderDetailPage />);
    expect(
      screen.getByText("Public biography unavailable in verified sources.")
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Custom Sparse Labs/i })
    ).toHaveAttribute("href", "/startups/st_custom_999");
  });
});
