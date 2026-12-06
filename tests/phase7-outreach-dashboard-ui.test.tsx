import React from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import {
  SAMPLE_DEMO_PROFILE,
  SEED_FOUNDERS,
  SEED_STARTUPS,
} from "@/data";
import type {
  EmailDraft,
  FounderMatchResult,
  FounderRecord,
  OutreachRecord,
  StartupRecord,
  TestEmailOutboxItem,
  UserProfile,
} from "@/types";

vi.mock("recharts", async () => {
  const actual = await vi.importActual<typeof import("recharts")>("recharts");
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
      <div style={{ width: 600, height: 240 }}>{children}</div>
    ),
  };
});

const mockState: {
  loading: boolean;
  error: string | null;
  mode: "demo" | "supabase";
  startups: StartupRecord[];
  founders: FounderRecord[];
  matches: FounderMatchResult[];
  matchEngineUsed: "all-MiniLM-L6-v2" | "tfidf-cosine-fallback" | null;
  drafts: EmailDraft[];
  outbox: TestEmailOutboxItem[];
  outreach: OutreachRecord[];
  profile: UserProfile;
  refreshAll: ReturnType<typeof vi.fn>;
  upsertOutreach: ReturnType<typeof vi.fn>;
  deleteOutreach: ReturnType<typeof vi.fn>;
} = {
  loading: false,
  error: null,
  mode: "demo",
  startups: [],
  founders: [],
  matches: [],
  matchEngineUsed: "tfidf-cosine-fallback",
  drafts: [],
  outbox: [],
  outreach: [],
  profile: SAMPLE_DEMO_PROFILE,
  refreshAll: vi.fn(),
  upsertOutreach: vi.fn(),
  deleteOutreach: vi.fn(),
};

vi.mock("@/hooks/use-foundrreach", () => ({
  useFoundrReach: () => mockState,
}));

import OutreachTrackerPage from "@/app/(app)/outreach/page";
import DashboardPage from "@/app/(app)/dashboard/page";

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
  const sarvam = SEED_STARTUPS.find((s) => s.id === "st_sarvam_ai")!;
  const hasura = SEED_STARTUPS.find((s) => s.id === "st_hasura")!;
  const fSoham = SEED_FOUNDERS.find((f) => f.id === "fnd_soham_ganatra")!;
  const fVivek = SEED_FOUNDERS.find((f) => f.id === "fnd_vivek_raghavan")!;
  const fTanmai = SEED_FOUNDERS.find((f) => f.id === "fnd_tanmai_gopal")!;

  mockState.loading = false;
  mockState.error = null;
  mockState.mode = "demo";
  mockState.startups = [composio, sarvam, hasura];
  mockState.founders = [fSoham, fVivek, fTanmai];
  mockState.profile = SAMPLE_DEMO_PROFILE;
  mockState.matchEngineUsed = "tfidf-cosine-fallback";

  mockState.matches = [
    {
      founder: fSoham,
      startup: composio,
      score: {
        overall: 82,
        semantic: 80,
        skills: 90,
        industryInterest: 85,
        locationCareer: 75,
        compatibilityCategory: "Strong Match",
      },
      explanation: {
        whyRelevant: "Match on TypeScript and AI Agents.",
        overlappingSkills: ["TypeScript"],
        overlappingInterests: ["AI Agents"],
        matchedCharacteristics: ["Location match: Bengaluru"],
        supportingEvidence: ["Matched TypeScript."],
      },
      engineUsed: "tfidf-cosine-fallback",
      computedAt: "2026-12-06T00:00:00.000Z",
    },
    {
      founder: fVivek,
      startup: sarvam,
      score: {
        overall: 60,
        semantic: 60,
        skills: 60,
        industryInterest: 60,
        locationCareer: 60,
        compatibilityCategory: "Good Fit",
      },
      explanation: {
        whyRelevant: "Match on Python and Bengaluru.",
        overlappingSkills: ["Python"],
        overlappingInterests: [],
        matchedCharacteristics: [],
        supportingEvidence: ["Matched Python."],
      },
      engineUsed: "tfidf-cosine-fallback",
      computedAt: "2026-12-06T00:00:00.000Z",
    },
    {
      founder: fTanmai,
      startup: hasura,
      score: {
        overall: 32,
        semantic: 35,
        skills: 30,
        industryInterest: 25,
        locationCareer: 30,
        compatibilityCategory: "Moderate Fit",
      },
      explanation: {
        whyRelevant: "Moderate GraphQL alignment.",
        overlappingSkills: [],
        overlappingInterests: [],
        matchedCharacteristics: [],
        supportingEvidence: ["Moderate match."],
      },
      engineUsed: "tfidf-cosine-fallback",
      computedAt: "2026-12-06T00:00:00.000Z",
    },
  ];

  mockState.drafts = [
    {
      id: "draft_1",
      founderId: fSoham.id,
      startupId: composio.id,
      tone: "Professional",
      subject: "Founding Engineer interest at Composio",
      body: "Hi Soham, grounded body.",
      wordCount: 92,
      factsUsed: [],
      warnings: [],
      isFallback: false,
      status: "Ready for review",
      createdAt: "2026-12-06T10:00:00.000Z",
      updatedAt: "2026-12-06T11:00:00.000Z",
    },
  ];

  mockState.outbox = [
    {
      id: "obx_1",
      draftId: "draft_1",
      founderId: fSoham.id,
      founderName: fSoham.fullName,
      startupName: composio.name,
      to: SAMPLE_DEMO_PROFILE.email,
      subject: "Founding Engineer interest at Composio",
      body: "Hi Soham, grounded body.",
      deliveryMode: "simulated",
      status: "Simulated (Demo Outbox)",
      messageId: null,
      safetyNote: "Simulated only",
      sentAt: "2026-12-06T11:30:00.000Z",
    },
  ];

  mockState.outreach = [
    {
      id: "out_1",
      founderId: fSoham.id,
      startupId: composio.id,
      status: "Follow-up planned",
      notes: "Send updated portfolio benchmark link.",
      nextFollowUpDate: "2026-12-18",
      activeDraftId: "draft_1",
      timeline: [
        { id: "e6", type: "status_changed", description: "Scheduled follow-up for 2026-12-18", timestamp: "2026-12-06T12:00:00.000Z" },
        { id: "e5", type: "test_sent", description: "Simulated (Demo Outbox) to demo@local", timestamp: "2026-12-06T11:30:00.000Z" },
        { id: "e4", type: "draft_updated", description: "Updated draft", timestamp: "2026-12-06T11:00:00.000Z" },
        { id: "e3", type: "draft_created", description: "Created draft", timestamp: "2026-12-06T10:00:00.000Z" },
        { id: "e2", type: "note_added", description: "Added research notes", timestamp: "2026-12-06T09:30:00.000Z" },
        { id: "e1", type: "saved", description: "Added founder to outreach tracker", timestamp: "2026-12-06T09:00:00.000Z" },
      ],
      createdAt: "2026-12-06T09:00:00.000Z",
      updatedAt: "2026-12-06T12:00:00.000Z",
    },
    {
      id: "out_2",
      founderId: fVivek.id,
      startupId: sarvam.id,
      status: "Replied",
      notes: "Founder replied on LinkedIn.",
      nextFollowUpDate: null,
      activeDraftId: null,
      timeline: [
        { id: "e7", type: "status_changed", description: "Manually marked status as \"Replied\"", timestamp: "2026-12-06T12:30:00.000Z" },
      ],
      createdAt: "2026-12-06T10:00:00.000Z",
      updatedAt: "2026-12-06T12:30:00.000Z",
    },
  ];

  mockState.refreshAll = vi.fn().mockResolvedValue(undefined);
  mockState.upsertOutreach = vi.fn().mockResolvedValue({});
  mockState.deleteOutreach = vi.fn().mockResolvedValue(true);
});

afterEach(() => {
  cleanup();
});

describe("Phase 7 UI: Outreach Tracker & Analytics Dashboard", () => {
  it("renders Outreach Tracker with email history, timeline expansion, status/notes/date updates, filters, and deletion", async () => {
    render(<OutreachTrackerPage />);

    // Manual tracking guarantee
    expect(
      screen.getByText(/Manual status tracking only — no automatic inbox or open\/reply polling/i)
    ).toBeInTheDocument();

    // Founder & Startup associations linked accurately
    expect(screen.getByRole("link", { name: "Soham Ganatra" })).toHaveAttribute(
      "href",
      "/founders/fnd_soham_ganatra"
    );
    expect(screen.getByRole("link", { name: "Composio" })).toHaveAttribute(
      "href",
      "/startups/st_composio"
    );

    // Email History visible (draft + simulated test send)
    expect(screen.getByText(/1 drafts · 1 test sends/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Draft: Founding Engineer interest at Composio/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Test Send: Founding Engineer interest at Composio/i)
    ).toBeInTheDocument();

    // Timeline expansion (> 5 events)
    expect(screen.queryByText("Added founder to outreach tracker")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Show all \(6\)/i }));
    expect(screen.getByText("Added founder to outreach tracker")).toBeInTheDocument();

    // Update status dropdown -> calls upsertOutreach
    fireEvent.click(
      screen.getByLabelText("Update status for Soham Ganatra")
    );
    fireEvent.click(screen.getByRole("option", { name: "Replied (Manual)" }));
    expect(mockState.upsertOutreach).toHaveBeenCalledWith(
      expect.objectContaining({
        founderId: "fnd_soham_ganatra",
        status: "Replied",
      })
    );

    // Edit follow-up date & save notes
    const dateInput = screen.getByLabelText("Next follow-up date:", {
      selector: "#followup-out_1",
    });
    fireEvent.change(dateInput, { target: { value: "2026-12-22" } });
    expect(mockState.upsertOutreach).toHaveBeenCalledWith(
      expect.objectContaining({
        founderId: "fnd_soham_ganatra",
        nextFollowUpDate: "2026-12-22",
      })
    );

    const notesBox = screen.getByDisplayValue("Send updated portfolio benchmark link.");
    fireEvent.change(notesBox, { target: { value: "Follow up with live deploy URL." } });
    fireEvent.click(screen.getAllByRole("button", { name: /Save Notes/i })[0]);
    expect(mockState.upsertOutreach).toHaveBeenCalledWith(
      expect.objectContaining({
        founderId: "fnd_soham_ganatra",
        notes: "Follow up with live deploy URL.",
      })
    );

    // Filter by "Scheduled follow-ups only" hides Vivek Raghavan
    fireEvent.click(
      screen.getByRole("button", { name: /Scheduled follow-ups only/i })
    );
    expect(screen.getByText("Soham Ganatra")).toBeInTheDocument();
    expect(screen.queryByText("Dr. Vivek Raghavan")).not.toBeInTheDocument();

    // Clear filters brings back Vivek Raghavan
    fireEvent.click(screen.getByRole("button", { name: /Clear filters/i }));
    expect(screen.getByText("Dr. Vivek Raghavan")).toBeInTheDocument();

    // Delete outreach confirmation
    fireEvent.click(screen.getByLabelText("Remove Soham Ganatra outreach entry"));
    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    await waitFor(() => {
      expect(mockState.deleteOutreach).toHaveBeenCalledWith("fnd_soham_ganatra");
    });
  });

  it("renders error retry and empty states cleanly on OutreachTrackerPage", () => {
    mockState.error = "Outreach query failed";
    const { rerender } = render(<OutreachTrackerPage />);
    expect(screen.getByText("Unable to load outreach pipeline")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Retry/i }));
    expect(mockState.refreshAll).toHaveBeenCalledTimes(1);

    mockState.error = null;
    mockState.outreach = [];
    rerender(<OutreachTrackerPage />);
    expect(screen.getByText("No outreach records yet")).toBeInTheDocument();
  });

  it("renders Dashboard with all 6 live KPI metrics, match distribution, recent activity, and manual-tracking notice", () => {
    mockState.outreach.push({
      id: "out_3",
      founderId: "fnd_tanmai_gopal",
      startupId: "st_hasura",
      status: "Archived",
      notes: "",
      nextFollowUpDate: null,
      activeDraftId: null,
      timeline: [],
      createdAt: "2026-12-06T08:00:00.000Z",
      updatedAt: "2026-12-06T08:00:00.000Z",
    });

    const { rerender } = render(<DashboardPage />);

    // Honest no automatic tracking banner
    expect(
      screen.getByText(
        /FoundrReach does not track email delivery, opens, or replies automatically/i
      )
    ).toBeInTheDocument();

    // All 6 KPI cards computed from active mockState records:
    // Total Startups=3, Total Founders=3, Recommended Founders(>=50%)=2, Saved Founders(non-archived)=2, Draft Emails=1, Test Sends=1
    expect(screen.getByText("Total Startups")).toBeInTheDocument();
    expect(screen.getByText("Total Founders")).toBeInTheDocument();
    expect(screen.getByText("Recommended Founders")).toBeInTheDocument();
    expect(screen.getByText("Saved Founders")).toBeInTheDocument();
    expect(screen.getByText("Draft Emails")).toBeInTheDocument();
    expect(screen.getByText("Test Sends")).toBeInTheDocument();
    expect(screen.getByText("1 manually marked Replied")).toBeInTheDocument();
    expect(screen.getByText("0 SMTP · 1 simulated")).toBeInTheDocument();

    // Match Distribution bucket readout
    expect(screen.getByText("Match Distribution")).toBeInTheDocument();
    expect(screen.getByText("75-100%:")).toBeInTheDocument();
    expect(screen.getByText("50-74%:")).toBeInTheDocument();

    // Recent Activity lists outreach timeline events linked to founders
    expect(screen.getByText("Recent Activity")).toBeInTheDocument();
    expect(
      screen.getByText('Manually marked status as "Replied"')
    ).toBeInTheDocument();

    // Error state retry
    mockState.error = "Dashboard sync error";
    rerender(<DashboardPage />);
    expect(screen.getByText("Unable to load workspace analytics")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Retry/i }));
    expect(mockState.refreshAll).toHaveBeenCalledTimes(1);
  });
});
