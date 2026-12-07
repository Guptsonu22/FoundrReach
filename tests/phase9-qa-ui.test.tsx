import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import {
  DEFAULT_APP_SETTINGS,
  SAMPLE_DEMO_PROFILE,
  SEED_FOUNDERS,
  SEED_STARTUPS,
} from "@/data";

const pushMock = vi.fn();
const refreshMock = vi.fn();
let currentSearchParams = "";

vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard",
  useRouter: () => ({
    push: pushMock,
    refresh: refreshMock,
  }),
  useSearchParams: () => new URLSearchParams(currentSearchParams),
}));

const toastMock = vi.fn();
vi.mock("@/components/ui/toast", () => ({
  useToast: () => ({ toast: toastMock }),
}));

const workspaceState = {
  loading: false,
  error: null as string | null,
  mode: "demo" as const,
  user: {
    id: "demo-user",
    email: SAMPLE_DEMO_PROFILE.email,
    name: SAMPLE_DEMO_PROFILE.fullName,
    mode: "demo" as const,
    createdAt: "2026-12-06T00:00:00.000Z",
  },
  profile: SAMPLE_DEMO_PROFILE,
  settings: DEFAULT_APP_SETTINGS,
  emailSafety: {
    smtpConfigured: false,
    testEmailToConfigured: false,
    maskedTestEmailTo: null,
    allowSimulatedDemoOutbox: true,
  },
  matchEngineUsed: "tfidf-cosine-fallback" as const,
  startups: SEED_STARTUPS,
  founders: SEED_FOUNDERS,
  refreshAll: vi.fn(),
  updateProfile: vi.fn().mockResolvedValue(true),
  updateSettings: vi.fn().mockResolvedValue(true),
  resetDemoWorkspace: vi.fn(),
};

vi.mock("@/hooks/use-foundrreach", () => ({
  useFoundrReach: () => workspaceState,
}));

import { AppShell } from "@/components/layout/app-shell";
import { AuthForm } from "@/features/auth/auth-form";
import HomePage from "@/app/page";
import NotFoundPage from "@/app/not-found";
import GlobalError from "@/app/error";
import DataSourcingPage from "@/app/(app)/data-sourcing/page";
import ProfilePage from "@/app/(app)/profile/page";
import SettingsPage from "@/app/(app)/settings/page";

describe("Phase 9 UI QA: Navigation, Mobile Drawer, Auth, Landing & Error Boundaries", () => {
  beforeEach(() => {
    currentSearchParams = "";
    pushMock.mockReset();
    refreshMock.mockReset();
    toastMock.mockReset();
    workspaceState.loading = false;
    workspaceState.error = null;
    workspaceState.refreshAll.mockReset();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("renders AppShell navigation, toggles mobile drawer cleanly, and signs out", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }));

    render(
      <AppShell>
        <div>Workspace Content</div>
      </AppShell>
    );

    expect(screen.getByText("Workspace Content")).toBeInTheDocument();
    expect(screen.getByText(/Demo Mode Active:/i)).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Dashboard" }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByRole("link", { name: "Outreach Tracker" }).length).toBeGreaterThanOrEqual(1);

    // Open and close mobile hamburger menu
    fireEvent.click(screen.getByRole("button", { name: "Open navigation menu" }));
    expect(screen.getByRole("button", { name: "Close navigation menu" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close navigation menu" }));
    expect(screen.queryByRole("button", { name: "Close navigation menu" })).not.toBeInTheDocument();

    // Sign out button
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith("/api/auth/logout", { method: "POST" });
      expect(pushMock).toHaveBeenCalledWith("/login");
    });
  });

  it("handles login submission, HTTP error alert display, and demo mode entry on AuthForm", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: "Invalid email or password." }), { status: 401 })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ user: { id: "u1", mode: "demo" } }), { status: 200 })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ user: { id: "demo-user", mode: "demo" } }), { status: 200 })
      );

    render(<AuthForm mode="login" supabaseConfigured={false} />);

    fireEvent.change(screen.getByLabelText("Email address"), {
      target: { value: "candidate@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "wrongpass" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password.");

    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "validpass123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith("/dashboard");
    });

    fireEvent.click(screen.getByRole("button", { name: "Continue in Demo Mode" }));
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        "/api/auth/demo",
        expect.objectContaining({ method: "POST" })
      );
    });
  });

  it("renders landing page with dataset counts, anchor links, and auth/demo CTAs", () => {
    render(<HomePage />);

    expect(
      screen.getByText("Discover founders. Build connections. Get opportunities.")
    ).toBeInTheDocument();
    expect(screen.getByText("28")).toBeInTheDocument();
    expect(screen.getByText("46")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Open Demo Workspace/i })).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /Sign up/i }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByRole("link", { name: /Sign in/i }).length).toBeGreaterThanOrEqual(1);
  });

  it("renders 404 NotFoundPage, GlobalError retry handler, and DataSourcingPage metrics", () => {
    const resetSpy = vi.fn();
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const { rerender } = render(<NotFoundPage />);
    expect(screen.getByText("Page not found")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go to Dashboard" })).toHaveAttribute(
      "href",
      "/dashboard"
    );

    rerender(<GlobalError error={new Error("Simulated boundary error")} reset={resetSpy} />);
    expect(screen.getByText("Something went wrong")).toBeInTheDocument();
    expect(screen.getByText("Simulated boundary error")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(resetSpy).toHaveBeenCalledTimes(1);

    rerender(<DataSourcingPage />);
    expect(screen.getByText(/Startup Database Sourcing & Email Cost Model/i)).toBeInTheDocument();
    expect(screen.getByText("Seed to Growth teams across 5 major Indian tech hubs")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Hunter\.io Pricing/i })).toHaveAttribute(
      "href",
      "https://hunter.io/pricing"
    );
    expect(screen.getByRole("link", { name: /NeverBounce Pricing/i })).toHaveAttribute(
      "href",
      "https://neverbounce.com/pricing"
    );
    expect(screen.getByText(/\$32\.50 USD amortized/i)).toBeInTheDocument();

    consoleSpy.mockRestore();
  });

  it("surfaces workspace errors with retry actions on ProfilePage and SettingsPage and displays ProfileCompletionCard", () => {
    workspaceState.error = "Failed to initialize workspace";

    const { rerender } = render(<ProfilePage />);
    expect(screen.getByText("Unable to load candidate profile")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Retry loading profile/i }));
    expect(workspaceState.refreshAll).toHaveBeenCalledTimes(1);

    rerender(<SettingsPage />);
    expect(screen.getByText("Unable to load workspace settings")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Retry/i }));
    expect(workspaceState.refreshAll).toHaveBeenCalledTimes(2);

    workspaceState.error = null;
    rerender(<ProfilePage />);
    expect(screen.getByText("Your Candidate Profile")).toBeInTheDocument();
    expect(
      screen.getByRole("progressbar", { name: "Profile completion percentage" })
    ).toBeInTheDocument();
  });

  it("blocks external open-redirect ?next URLs and hides Demo button when Supabase Auth is active", async () => {
    currentSearchParams = "next=https://evil.example/phish";
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ user: { id: "u1", mode: "supabase" } }), { status: 200 })
    );

    render(<AuthForm mode="login" supabaseConfigured={true} />);

    expect(screen.queryByRole("button", { name: "Continue in Demo Mode" })).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Email address"), {
      target: { value: "live@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "secret123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith("/dashboard");
    });
  });
});
