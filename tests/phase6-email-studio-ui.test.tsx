import React from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import {
  DEFAULT_APP_SETTINGS,
  SAMPLE_DEMO_PROFILE,
  SEED_FOUNDERS,
  SEED_STARTUPS,
} from "@/data";
import type {
  AppSettings,
  EmailDraft,
  EmailSafetyConfig,
  FounderMatchResult,
  TestEmailOutboxItem,
  UserProfile,
} from "@/types";

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams("founderId=fnd_soham_ganatra"),
}));

const mockState: {
  loading: boolean;
  error: string | null;
  matches: FounderMatchResult[];
  profile: UserProfile;
  settings: AppSettings;
  drafts: EmailDraft[];
  outbox: TestEmailOutboxItem[];
  emailSafety: EmailSafetyConfig;
  refreshAll: ReturnType<typeof vi.fn>;
  saveDraft: ReturnType<typeof vi.fn>;
  deleteDraft: ReturnType<typeof vi.fn>;
  sendTestEmail: ReturnType<typeof vi.fn>;
  saveEmailResearch: ReturnType<typeof vi.fn>;
} = {
  loading: false,
  error: null,
  matches: [],
  profile: SAMPLE_DEMO_PROFILE,
  settings: DEFAULT_APP_SETTINGS,
  drafts: [],
  outbox: [],
  emailSafety: {
    smtpConfigured: false,
    testEmailToConfigured: false,
    maskedTestEmailTo: null,
    allowSimulatedDemoOutbox: true,
  },
  refreshAll: vi.fn(),
  saveDraft: vi.fn(),
  deleteDraft: vi.fn(),
  sendTestEmail: vi.fn(),
  saveEmailResearch: vi.fn(),
};

vi.mock("@/hooks/use-foundrreach", () => ({
  useFoundrReach: () => mockState,
}));

import EmailStudioPage from "@/app/(app)/email-studio/page";
import { EmailResearchPanel } from "@/features/founders/email-research-panel";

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
  const composio = SEED_STARTUPS.find((s) => s.id === "st_composio")!;
  const soham = SEED_FOUNDERS.find((f) => f.id === "fnd_soham_ganatra")!;

  mockState.loading = false;
  mockState.error = null;
  mockState.profile = SAMPLE_DEMO_PROFILE;
  mockState.settings = DEFAULT_APP_SETTINGS;
  mockState.drafts = [];
  mockState.outbox = [
    {
      id: "obx_1",
      draftId: null,
      founderId: soham.id,
      founderName: soham.fullName,
      startupName: composio.name,
      to: SAMPLE_DEMO_PROFILE.email,
      subject: "Founding Engineer inquiry: Composio (TypeScript)",
      body: "Hi Soham...",
      deliveryMode: "simulated",
      status: "Simulated (Demo Outbox)",
      messageId: null,
      safetyNote: "SMTP is not configured. Logged to Simulated Outbox only.",
      sentAt: "2026-12-06T12:00:00.000Z",
    },
  ];
  mockState.matches = [
    {
      founder: soham,
      startup: composio,
      score: {
        overall: 85,
        semantic: 80,
        skills: 95,
        industryInterest: 90,
        locationCareer: 80,
        compatibilityCategory: "Strong Match",
      },
      explanation: {
        whyRelevant: "Matched TypeScript and Agent Tooling.",
        overlappingSkills: ["TypeScript", "Python"],
        overlappingInterests: ["AI Agents"],
        matchedCharacteristics: ["Location match: Bengaluru"],
        supportingEvidence: ["Matched TypeScript stack."],
      },
      engineUsed: "tfidf-cosine-fallback",
      computedAt: "2026-12-06T00:00:00.000Z",
    },
  ];

  mockState.refreshAll = vi.fn().mockResolvedValue(undefined);
  mockState.saveDraft = vi.fn().mockImplementation(async (d) => ({
    ...d,
    id: d.id ?? "draft_created_1",
    createdAt: "2026-12-06T12:00:00.000Z",
    updatedAt: "2026-12-06T12:00:00.000Z",
  }));
  mockState.deleteDraft = vi.fn().mockResolvedValue(true);
  mockState.sendTestEmail = vi.fn().mockResolvedValue(mockState.outbox[0]);
  mockState.saveEmailResearch = vi.fn().mockResolvedValue(true);

  globalThis.fetch = vi.fn(async (input) => {
    const url = typeof input === "string" ? input : input.toString();
    if (url.includes("/api/email/generate")) {
      return new Response(
        JSON.stringify({
          generated: {
            subject: "Founding Engineer inquiry: Composio (TypeScript)",
            body: "Hi Soham,\n\nI am writing about Composio.\n\nBest regards,\nAarav Sharma",
            wordCount: 15,
            factsUsed: [
              { source: "Founder Record", label: "Founder & Role", value: "Soham Ganatra (Co-Founder & CEO)" },
              { source: "User Profile", label: "Overlapping Skills", value: "TypeScript, Python" },
            ],
            warnings: [],
            isFallback: false,
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }
    if (url.includes("/api/email/verify")) {
      return new Response(
        JSON.stringify({
          verification: {
            email: "support@composio.dev",
            syntaxValid: true,
            domain: "composio.dev",
            hasMxRecords: true,
            mxHosts: ["aspmx.l.google.com"],
            isRoleAccount: true,
            isDisposableDomain: false,
            status: "MX Validated",
            disclaimer:
              "MX validation confirms the domain accepts mail; it does not prove an individual mailbox exists.",
            checkedAt: "2026-12-06T12:00:00.000Z",
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }
    return new Response(JSON.stringify({}), { status: 404 });
  }) as typeof fetch;
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("Phase 6 UI: Email Studio, Personalization Facts, MX Panel & Test Send", () => {
  it("loads generated email, allows editing subject/body, switching preview, saving, deleting, and test-sending", async () => {
    render(<EmailStudioPage />);

    await waitFor(() => {
      expect(screen.getByLabelText("Subject Line")).toHaveValue(
        "Founding Engineer inquiry: Composio (TypeScript)"
      );
    });

    // Transparent Personalization Facts Panel + Email Discovery provenance panel
    expect(screen.getByText("Transparent Personalization Facts")).toBeInTheDocument();
    expect(screen.getByText("Founder & Role")).toBeInTheDocument();
    expect(screen.getByText("Contact Discovery & Verification")).toBeInTheDocument();
    expect(
      screen.getByText(
        /MX validation confirms domain mail acceptance; it does not verify an individual mailbox exists/i
      )
    ).toBeInTheDocument();

    // Edit Subject & Body, verify Preview renders updated draft
    fireEvent.change(screen.getByLabelText("Subject Line"), {
      target: { value: "Edited Subject for Composio" },
    });
    fireEvent.change(screen.getByLabelText("Email Body"), {
      target: { value: "Hi Soham, edited grounded body for Composio." },
    });

    fireEvent.mouseDown(screen.getByRole("tab", { name: /Preview/i }));
    fireEvent.click(screen.getByRole("tab", { name: /Preview/i }));
    expect(
      await screen.findByText("Hi Soham, edited grounded body for Composio.")
    ).toBeInTheDocument();

    // Regenerate triggers API again
    fireEvent.click(screen.getByRole("button", { name: /Regenerate/i }));
    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalledWith(
        "/api/email/generate",
        expect.anything()
      );
    });

    // Save draft sets activeDraftId enabling Delete Draft
    fireEvent.click(screen.getByRole("button", { name: /Save Draft/i }));
    await waitFor(() => {
      expect(mockState.saveDraft).toHaveBeenCalledTimes(1);
    });

    // Simulate Test Send triggers safe send handler & shows Outbox history
    fireEvent.click(screen.getByRole("button", { name: /Simulate Test Send to Outbox/i }));
    await waitFor(() => {
      expect(mockState.sendTestEmail).toHaveBeenCalledWith(
        expect.objectContaining({
          founderId: "fnd_soham_ganatra",
          simulateOnly: true,
        })
      );
    });
    expect(screen.getByText("Simulated (Demo Outbox)")).toBeInTheDocument();

    // Delete Draft flow via ConfirmDialog
    fireEvent.click(screen.getByRole("button", { name: /Delete Draft/i }));
    fireEvent.click(screen.getByRole("button", { name: "Delete draft" }));
    await waitFor(() => {
      expect(mockState.deleteDraft).toHaveBeenCalledWith("draft_created_1");
    });
  });

  it("renders error retry and empty state cleanly in EmailStudioPage", () => {
    mockState.error = "Unable to connect";
    const { rerender } = render(<EmailStudioPage />);
    expect(screen.getByText("Unable to load Email Studio")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Retry/i }));
    expect(mockState.refreshAll).toHaveBeenCalledTimes(1);

    mockState.error = null;
    mockState.matches = [];
    rerender(<EmailStudioPage />);
    expect(screen.getByText("No target founders available")).toBeInTheDocument();
  });

  it("runs syntax + DNS MX check with disclaimer and saves email discovery provenance in EmailResearchPanel", async () => {
    const composio = SEED_STARTUPS.find((s) => s.id === "st_composio")!;
    const soham = SEED_FOUNDERS.find((f) => f.id === "fnd_soham_ganatra")!;

    render(<EmailResearchPanel founder={soham} startup={composio} />);

    expect(screen.getByText("Stored Email Discovery Metadata")).toBeInTheDocument();
    expect(
      screen.getByText(/MX validation confirms the domain accepts mail; it does not prove an individual mailbox exists/i)
    ).toBeInTheDocument();

    // Run Check MX
    fireEvent.click(screen.getByRole("button", { name: /Check MX/i }));
    await waitFor(() => {
      expect(screen.getByText("MX Validated")).toBeInTheDocument();
      expect(screen.getByText(/aspmx\.l\.google\.com/i)).toBeInTheDocument();
    });

    // Save Verified Contact Source
    fireEvent.click(
      screen.getByRole("button", { name: /Save Verified Contact Source/i })
    );
    await waitFor(() => {
      expect(mockState.saveEmailResearch).toHaveBeenCalledWith(
        expect.objectContaining({
          founderId: soham.id,
          email: "support@composio.dev",
          verificationStatus: "MX Validated",
        })
      );
    });

    // Clearing email shows validation alert
    fireEvent.change(screen.getByLabelText("Contact Email Address"), {
      target: { value: "" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /Save Verified Contact Source/i })
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      /Both email address and official source URL are required/i
    );
  });
});
