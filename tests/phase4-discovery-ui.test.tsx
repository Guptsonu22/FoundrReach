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
  updateCustomStartup: ReturnType<typeof vi.fn>;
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
  updateCustomStartup: vi.fn(),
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
  mockState.updateCustomStartup = vi.fn().mockResolvedValue(true);
  mockState.saveEmailResearch = vi.fn().mockResolvedValue(true);
  mockPush.mockReset();
});

afterEach(() => {
  cleanup();
});

describe("Phase 4 UI: Startup & Founder Discovery, Detail Pages, Links, Provenance & States", () => {
  it("renders Startup Directory loading/error/empty states, all 5 filters, links, add modal, and delete confirmation", async () => {
    // Loading state check
    mockState.loading = true;
    const { container, rerender } = render(<StartupsDiscoveryPage />);
    expect(container.querySelector(".animate-pulse")).toBeInTheDocument();

    // Error state check
    mockState.loading = false;
    mockState.error = "Database connection offline";
    rerender(<StartupsDiscoveryPage />);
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
    expect(screen.getByRole("link", { name: "Composio" })).toHaveAttribute(
      "href",
      "/startups/st_composio"
    );

    // Industry filter (Artificial Intelligence -> Sarvam AI)
    fireEvent.click(screen.getByLabelText("Filter startups by industry"));
    fireEvent.click(screen.getByRole("option", { name: "Artificial Intelligence" }));
    expect(screen.getByText("Sarvam AI")).toBeInTheDocument();
    expect(screen.queryByText("Composio")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Clear filters/i }));

    // Location filter (Pune -> Custom Sparse Labs)
    fireEvent.click(screen.getByLabelText("Filter startups by location"));
    fireEvent.click(screen.getByRole("option", { name: "Pune" }));
    expect(screen.getByText("Custom Sparse Labs")).toBeInTheDocument();
    expect(screen.queryByText("Composio")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Clear filters/i }));

    // Stage filter (Series A -> only Composio)
    fireEvent.click(screen.getByLabelText("Filter startups by stage"));
    fireEvent.click(screen.getByRole("option", { name: "Series A" }));
    expect(screen.getByText("Composio")).toBeInTheDocument();
    expect(screen.queryByText("Sarvam AI")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Clear filters/i }));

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

    // Open Add Researched Startup dialog, verify validation alert, then valid submit
    fireEvent.click(screen.getByRole("button", { name: /Add Researched Startup/i }));
    fireEvent.click(screen.getByRole("button", { name: /Save Startup & Founder/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Startup name and founder full name are required."
    );
    expect(mockState.addCustomStartup).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Startup Name *"), {
      target: { value: "Indus Compute" },
    });
    fireEvent.change(screen.getByLabelText("Official Website *"), {
      target: { value: "https://induscompute.example.in" },
    });
    fireEvent.change(screen.getByLabelText("Verification Source URL *"), {
      target: { value: "https://induscompute.example.in/about" },
    });
    fireEvent.change(screen.getByLabelText("Verified Description *"), {
      target: { value: "Deterministic cloud execution nodes engineered in Pune." },
    });
    fireEvent.change(screen.getByLabelText("Founder Full Name *"), {
      target: { value: "Rohan Deshpande" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Save Startup & Founder/i }));
    await waitFor(() => {
      expect(mockState.addCustomStartup).toHaveBeenCalledWith(
        expect.objectContaining({
          startupName: "Indus Compute",
          founderName: "Rohan Deshpande",
          founderBackground: "",
        })
      );
    });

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

  it("renders Startup Detail Page with provenance, source links, bookmarking, custom edit/delete, and missing/error states", async () => {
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

    // Navigation links exist
    expect(
      screen.getByRole("link", { name: /Back to Startup Directory/i })
    ).toHaveAttribute("href", "/startups");
    expect(
      screen.getByRole("link", { name: /Founder Profile/i })
    ).toHaveAttribute("href", "/founders/fnd_custom_999");

    // Bookmark founder inside startup detail page
    fireEvent.click(screen.getByLabelText("Save Nikhil Deshmukh"));
    expect(mockState.upsertOutreach).toHaveBeenCalledWith({
      founderId: "fnd_custom_999",
      startupId: "st_custom_999",
      status: "Saved",
    });

    // Edit Custom Startup modal updates via updateCustomStartup
    fireEvent.click(screen.getByRole("button", { name: /Edit Custom Startup/i }));
    fireEvent.change(screen.getByLabelText("Stage *"), {
      target: { value: "Seed" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Save Changes/i }));
    await waitFor(() => {
      expect(mockState.updateCustomStartup).toHaveBeenCalledWith(
        expect.objectContaining({
          id: "st_custom_999",
          stage: "Seed",
        })
      );
    });

    // Error state check
    mockState.error = "Failed to load";
    rerender(<StartupDetailPage />);
    expect(screen.getByText("Unable to load startup details")).toBeInTheDocument();

    // Missing startup ID shows EmptyState
    mockState.error = null;
    mockUseParams.mockReturnValue({ id: "st_missing" });
    rerender(<StartupDetailPage />);
    expect(screen.getByText("Startup not found")).toBeInTheDocument();
  });

  it("renders Founder Directory filters across all 5 dimensions, toggles, fallback without matches, empty and error states", () => {
    // Error retry state check
    mockState.error = "Directory unavailable";
    const { rerender } = render(<FoundersDirectoryPage />);
    expect(screen.getByText("Unable to load founder directory")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Retry loading founders/i }));
    expect(mockState.refreshAll).toHaveBeenCalledTimes(1);

    // Fallback check when matches array is empty while founders/startups exist
    mockState.error = null;
    const savedMatches = mockState.matches;
    mockState.matches = [];
    rerender(<FoundersDirectoryPage />);
    expect(screen.getByText("Soham Ganatra")).toBeInTheDocument();
    mockState.matches = savedMatches;
    rerender(<FoundersDirectoryPage />);

    expect(screen.getByText("Dr. Vivek Raghavan")).toBeInTheDocument();
    expect(screen.getAllByText("Official Bio").length).toBeGreaterThanOrEqual(1);

    // Search query filter
    fireEvent.change(screen.getByLabelText("Search founders or startups"), {
      target: { value: "Tanmai" },
    });
    expect(screen.getByText("Tanmai Gopal")).toBeInTheDocument();
    expect(screen.queryByText("Soham Ganatra")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Clear filters/i }));

    // Industry + Stage + Location + Tech filters
    fireEvent.click(screen.getByLabelText("Filter by industry"));
    fireEvent.click(screen.getByRole("option", { name: "Developer Tools" }));
    expect(screen.getByText("Tanmai Gopal")).toBeInTheDocument();
    expect(screen.queryByText("Dr. Vivek Raghavan")).not.toBeInTheDocument();

    fireEvent.click(screen.getByLabelText("Filter by stage"));
    fireEvent.click(screen.getByRole("option", { name: "Series C" }));
    expect(screen.getByText("Tanmai Gopal")).toBeInTheDocument();
    expect(screen.queryByText("Nikhil Deshmukh")).not.toBeInTheDocument();

    fireEvent.click(screen.getByLabelText("Filter by location"));
    fireEvent.click(screen.getByRole("option", { name: "Bengaluru" }));
    expect(screen.getByText("Tanmai Gopal")).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText("Filter by technology"));
    fireEvent.click(screen.getByRole("option", { name: "Rust" }));
    expect(screen.getByText("Tanmai Gopal")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Clear filters/i }));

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

    // Combination yielding zero shows EmptyState + Reset
    fireEvent.change(screen.getByLabelText("Search founders or startups"), {
      target: { value: "no-founder-xyz" },
    });
    expect(screen.getByText("No founders match these filters")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Reset all filters/i }));
    expect(screen.getByText("Nikhil Deshmukh")).toBeInTheDocument();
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

    // Not found state
    mockUseParams.mockReturnValue({ id: "fnd_nonexistent" });
    rerender(<FounderDetailPage />);
    expect(screen.getByText("Founder not found")).toBeInTheDocument();
  });
});
