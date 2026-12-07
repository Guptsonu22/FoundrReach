"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  DEFAULT_APP_SETTINGS,
  SAMPLE_DEMO_PROFILE,
  SEED_FOUNDERS,
  SEED_STARTUPS,
} from "@/data";
import { createId } from "@/lib/utils";
import type {
  AppMode,
  AppSettings,
  AuthUser,
  EmailDraft,
  EmailSafetyConfig,
  FounderMatchResult,
  FounderRecord,
  MatchingWeights,
  OutreachRecord,
  OutreachStatus,
  StartupRecord,
  TestEmailOutboxItem,
  UserProfile,
} from "@/types";
import { useToast } from "@/components/ui/toast";

const DEMO_STORAGE_KEY = "foundrreach_demo_workspace_v1";

interface PersistedDemoData {
  profile: UserProfile;
  settings: AppSettings;
  customStartups: StartupRecord[];
  customFounders: FounderRecord[];
  emailOverrides: Record<
    string,
    Pick<
      FounderRecord,
      | "publicEmail"
      | "emailAvailability"
      | "emailVerificationStatus"
      | "emailDiscoveryMethod"
      | "emailSourceUrl"
      | "mxRecordsSummary"
    >
  >;
  drafts: EmailDraft[];
  outbox: TestEmailOutboxItem[];
  outreach: OutreachRecord[];
}

interface FoundrReachContextValue {
  loading: boolean;
  error: string | null;
  mode: AppMode;
  user: AuthUser | null;
  profile: UserProfile;
  settings: AppSettings;
  startups: StartupRecord[];
  founders: FounderRecord[];
  matches: FounderMatchResult[];
  matchEngineUsed: "all-MiniLM-L6-v2" | "tfidf-cosine-fallback" | null;
  matchingLoading: boolean;
  drafts: EmailDraft[];
  outbox: TestEmailOutboxItem[];
  outreach: OutreachRecord[];
  emailSafety: EmailSafetyConfig;
  refreshAll: () => Promise<void>;
  runMatching: (
    overrideProfile?: UserProfile,
    overrideWeights?: MatchingWeights,
    overrideLocalEmbeddings?: boolean
  ) => Promise<void>;
  updateProfile: (nextProfile: UserProfile) => Promise<boolean>;
  saveDraft: (draft: Omit<EmailDraft, "id" | "createdAt" | "updatedAt"> & { id?: string }) => Promise<EmailDraft | null>;
  deleteDraft: (draftId: string) => Promise<boolean>;
  sendTestEmail: (payload: {
    to: string;
    subject: string;
    body: string;
    founderId: string;
    founderName: string;
    startupName: string;
    draftId?: string | null;
    simulateOnly?: boolean;
  }) => Promise<TestEmailOutboxItem | null>;
  upsertOutreach: (payload: {
    founderId: string;
    startupId: string;
    status: OutreachStatus;
    notes?: string;
    nextFollowUpDate?: string | null;
    activeDraftId?: string | null;
  }) => Promise<OutreachRecord | null>;
  deleteOutreach: (founderId: string) => Promise<boolean>;
  saveEmailResearch: (payload: {
    founderId: string;
    email: string;
    sourceUrl: string;
    discoveryMethod: FounderRecord["emailDiscoveryMethod"];
    verificationStatus: FounderRecord["emailVerificationStatus"];
    mxRecordsSummary?: string | null;
  }) => Promise<boolean>;
  addCustomStartup: (payload: {
    startupName: string;
    officialWebsite: string;
    industry: string;
    subSector: string;
    headquarters: string;
    description: string;
    stage: string;
    technologies: string[];
    hiringRelevance: string;
    sourceUrl: string;
    founderName: string;
    founderRole: string;
    founderBackground: string;
    founderProfileUrl?: string;
  }) => Promise<boolean>;
  deleteCustomStartup: (startupId: string) => Promise<boolean>;
  updateCustomStartup: (payload: {
    id: string;
    startupName?: string;
    officialWebsite?: string;
    industry?: string;
    subSector?: string;
    headquarters?: string;
    description?: string;
    stage?: string;
    technologies?: string[];
    hiringRelevance?: string;
    sourceUrl?: string;
    founderName?: string;
    founderRole?: string;
    founderBackground?: string;
    founderProfileUrl?: string;
  }) => Promise<boolean>;
  updateSettings: (next: AppSettings) => Promise<boolean>;
  resetDemoWorkspace: () => void;
}

const FoundrReachContext = createContext<FoundrReachContextValue | null>(null);

function readBrowserDemoState(): Partial<PersistedDemoData> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as Partial<PersistedDemoData>;
  } catch {
    return null;
  }
}

function writeBrowserDemoState(data: PersistedDemoData) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota issues
  }
}

export function FoundrReachProvider({
  children,
  initialUser,
}: {
  children: React.ReactNode;
  initialUser: AuthUser | null;
}) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<AppMode>(initialUser?.mode ?? "demo");
  const [user, setUser] = useState<AuthUser | null>(initialUser);
  const [profile, setProfile] = useState<UserProfile>(SAMPLE_DEMO_PROFILE);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_APP_SETTINGS);
  const [startups, setStartups] = useState<StartupRecord[]>(SEED_STARTUPS);
  const [founders, setFounders] = useState<FounderRecord[]>(SEED_FOUNDERS);
  const [matches, setMatches] = useState<FounderMatchResult[]>([]);
  const [matchEngineUsed, setMatchEngineUsed] = useState<
    "all-MiniLM-L6-v2" | "tfidf-cosine-fallback" | null
  >(null);
  const [matchingLoading, setMatchingLoading] = useState(false);
  const [drafts, setDrafts] = useState<EmailDraft[]>([]);
  const [outbox, setOutbox] = useState<TestEmailOutboxItem[]>([]);
  const [outreach, setOutreach] = useState<OutreachRecord[]>([]);
  const [emailSafety, setEmailSafety] = useState<EmailSafetyConfig>({
    smtpConfigured: false,
    testEmailToConfigured: false,
    maskedTestEmailTo: null,
    allowSimulatedDemoOutbox: true,
  });

  const persistDemoIfNeeded = useCallback(
    (partial: Partial<PersistedDemoData>) => {
      if (mode !== "demo") return;
      const current = readBrowserDemoState() ?? {};
      const next: PersistedDemoData = {
        profile: partial.profile ?? current.profile ?? profile,
        settings: partial.settings ?? current.settings ?? settings,
        customStartups: partial.customStartups ?? current.customStartups ?? [],
        customFounders: partial.customFounders ?? current.customFounders ?? [],
        emailOverrides: partial.emailOverrides ?? current.emailOverrides ?? {},
        drafts: partial.drafts ?? current.drafts ?? drafts,
        outbox: partial.outbox ?? current.outbox ?? outbox,
        outreach: partial.outreach ?? current.outreach ?? outreach,
      };
      writeBrowserDemoState(next);
    },
    [drafts, mode, outbox, outreach, profile, settings]
  );

  const runMatching = useCallback(
    async (
      overrideProfile?: UserProfile,
      overrideWeights?: MatchingWeights,
      overrideLocalEmbeddings?: boolean
    ) => {
      setMatchingLoading(true);
      try {
        const res = await fetch("/api/match", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            profile: overrideProfile ?? profile,
            weights: overrideWeights ?? settings.matchingWeights,
            enableLocalEmbeddings:
              overrideLocalEmbeddings ?? settings.enableLocalEmbeddings,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Failed to compute matches");
        }
        setMatches(data.matches ?? []);
        setMatchEngineUsed(data.engineUsed ?? "tfidf-cosine-fallback");
      } catch (err) {
        toast({
          type: "error",
          title: "Matching engine error",
          description:
            err instanceof Error ? err.message : "Could not rank founder matches",
        });
      } finally {
        setMatchingLoading(false);
      }
    },
    [profile, settings.enableLocalEmbeddings, settings.matchingWeights, toast]
  );

  const refreshAll = useCallback(async () => {
    setError(null);
    try {
      const [
        sessionRes,
        profileRes,
        directoryRes,
        draftsRes,
        outboxRes,
        outreachRes,
        settingsRes,
      ] = await Promise.all([
        fetch("/api/auth/session"),
        fetch("/api/profile"),
        fetch("/api/startups"),
        fetch("/api/email/drafts"),
        fetch("/api/email/send-test"),
        fetch("/api/outreach"),
        fetch("/api/settings"),
      ]);

      const [
        sessionJson,
        profileJson,
        directoryJson,
        draftsJson,
        outboxJson,
        outreachJson,
        settingsJson,
      ] = await Promise.all([
        sessionRes.json(),
        profileRes.json(),
        directoryRes.json(),
        draftsRes.json(),
        outboxRes.json(),
        outreachRes.json(),
        settingsRes.json(),
      ]);

      if (!directoryRes.ok) {
        throw new Error(
          directoryJson.error || "Failed to load researched startup directory"
        );
      }
      if (!profileRes.ok && profileRes.status !== 401) {
        throw new Error(profileJson.error || "Failed to load user profile");
      }
      if (!draftsRes.ok && draftsRes.status !== 401) {
        throw new Error(draftsJson.error || "Failed to load saved email drafts");
      }
      if (!outboxRes.ok && outboxRes.status !== 401) {
        throw new Error(outboxJson.error || "Failed to load outbox history");
      }
      if (!outreachRes.ok && outreachRes.status !== 401) {
        throw new Error(outreachJson.error || "Failed to load outreach records");
      }
      if (!settingsRes.ok && settingsRes.status !== 401) {
        throw new Error(settingsJson.error || "Failed to load workspace settings");
      }

      const activeMode: AppMode =
        sessionJson.user?.mode ?? (directoryJson.mode === "supabase" ? "supabase" : "demo");
      setUser(sessionJson.user ?? initialUser);
      setMode(activeMode);

      let activeProfile: UserProfile = profileJson.profile ?? SAMPLE_DEMO_PROFILE;
      let activeSettings: AppSettings = settingsJson.settings ?? DEFAULT_APP_SETTINGS;
      let activeStartups: StartupRecord[] = directoryJson.startups ?? SEED_STARTUPS;
      let activeFounders: FounderRecord[] = directoryJson.founders ?? SEED_FOUNDERS;
      let activeDrafts: EmailDraft[] = draftsJson.drafts ?? [];
      let activeOutbox: TestEmailOutboxItem[] = outboxJson.outbox ?? [];
      let activeOutreach: OutreachRecord[] = outreachJson.records ?? [];

      if (activeMode === "demo") {
        const browserDemo = readBrowserDemoState();
        if (browserDemo) {
          if (browserDemo.profile) activeProfile = browserDemo.profile;
          if (browserDemo.settings) activeSettings = browserDemo.settings;
          if (Array.isArray(browserDemo.drafts)) activeDrafts = browserDemo.drafts;
          if (Array.isArray(browserDemo.outbox)) activeOutbox = browserDemo.outbox;
          if (Array.isArray(browserDemo.outreach)) activeOutreach = browserDemo.outreach;
          if (browserDemo.customStartups?.length) {
            const existingIds = new Set(activeStartups.map((s) => s.id));
            activeStartups = [
              ...browserDemo.customStartups.filter((s) => !existingIds.has(s.id)),
              ...activeStartups,
            ];
          }
          if (browserDemo.customFounders?.length) {
            const existingIds = new Set(activeFounders.map((f) => f.id));
            activeFounders = [
              ...browserDemo.customFounders.filter((f) => !existingIds.has(f.id)),
              ...activeFounders,
            ];
          }
          if (browserDemo.emailOverrides) {
            activeFounders = activeFounders.map((f) => {
              const ov = browserDemo.emailOverrides?.[f.id];
              return ov ? { ...f, ...ov } : f;
            });
          }
        }
      }

      setProfile(activeProfile);
      setSettings(activeSettings);
      setStartups(activeStartups);
      setFounders(activeFounders);
      setDrafts(activeDrafts);
      setOutbox(activeOutbox);
      setOutreach(activeOutreach);
      if (outboxJson.safety) {
        setEmailSafety(outboxJson.safety);
      }

      // Compute initial matches right away
      setMatchingLoading(true);
      const matchRes = await fetch("/api/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile: activeProfile,
          weights: activeSettings.matchingWeights,
          enableLocalEmbeddings: activeSettings.enableLocalEmbeddings,
        }),
      });
      const matchData = await matchRes.json().catch(() => ({}));
      if (matchRes.ok) {
        setMatches(matchData.matches ?? []);
        setMatchEngineUsed(matchData.engineUsed ?? "tfidf-cosine-fallback");
      } else {
        toast({
          type: "error",
          title: "Matching engine error",
          description: matchData.error || "Could not rank founders during workspace load",
        });
      }
      setMatchingLoading(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to initialize workspace");
    } finally {
      setLoading(false);
    }
  }, [initialUser, toast]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) {
        void refreshAll();
      }
    });
    return () => {
      active = false;
    };
  }, [refreshAll]);

  const updateProfile = useCallback(
    async (nextProfile: UserProfile): Promise<boolean> => {
      try {
        const res = await fetch("/api/profile", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(nextProfile),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Failed to save profile");
        }
        const saved: UserProfile = data.profile ?? nextProfile;
        setProfile(saved);
        persistDemoIfNeeded({ profile: saved });
        toast({
          type: "success",
          title: "Profile saved",
          description: "Recalculating founder match rankings from your updated facts.",
        });
        await runMatching(saved);
        return true;
      } catch (err) {
        toast({
          type: "error",
          title: "Could not save profile",
          description: err instanceof Error ? err.message : "Validation error",
        });
        return false;
      }
    },
    [persistDemoIfNeeded, runMatching, toast]
  );

  const upsertOutreach = useCallback(
    async (payload: {
      founderId: string;
      startupId: string;
      status: OutreachStatus;
      notes?: string;
      nextFollowUpDate?: string | null;
      activeDraftId?: string | null;
    }): Promise<OutreachRecord | null> => {
      try {
        const res = await fetch("/api/outreach", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to update outreach");
        const saved: OutreachRecord = data.record;
        const nextList = [
          saved,
          ...outreach.filter((r) => r.founderId !== saved.founderId),
        ];
        setOutreach(nextList);
        persistDemoIfNeeded({ outreach: nextList });
        toast({
          type: "success",
          title:
            payload.status === "Saved" && !outreach.some((r) => r.founderId === saved.founderId)
              ? "Founder bookmarked"
              : `Outreach updated (${saved.status})`,
          description:
            saved.status === "Replied"
              ? "Logged manually (no automatic inbox polling)."
              : saved.nextFollowUpDate
              ? `Next follow-up: ${saved.nextFollowUpDate}`
              : undefined,
        });
        return saved;
      } catch (err) {
        toast({
          type: "error",
          title: "Outreach update failed",
          description: err instanceof Error ? err.message : "Error",
        });
        return null;
      }
    },
    [outreach, persistDemoIfNeeded, toast]
  );

  const deleteOutreach = useCallback(
    async (founderId: string): Promise<boolean> => {
      try {
        const res = await fetch(
          `/api/outreach?founderId=${encodeURIComponent(founderId)}`,
          { method: "DELETE" }
        );
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || "Failed to remove outreach item");
        }
        const nextList = outreach.filter((r) => r.founderId !== founderId);
        setOutreach(nextList);
        persistDemoIfNeeded({ outreach: nextList });
        toast({ type: "info", title: "Removed from outreach tracker" });
        return true;
      } catch (err) {
        toast({
          type: "error",
          title: "Delete failed",
          description: err instanceof Error ? err.message : "Error",
        });
        return false;
      }
    },
    [outreach, persistDemoIfNeeded, toast]
  );

  const saveDraft = useCallback(
    async (
      draftInput: Omit<EmailDraft, "id" | "createdAt" | "updatedAt"> & {
        id?: string;
      }
    ): Promise<EmailDraft | null> => {
      try {
        const res = await fetch("/api/email/drafts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(draftInput),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to save draft");
        const saved: EmailDraft = data.draft;
        const nextDrafts = [
          saved,
          ...drafts.filter((d) => d.id !== saved.id),
        ];
        setDrafts(nextDrafts);

        // Sync local outreach view
        const existingOut = outreach.find((o) => o.founderId === saved.founderId);
        const now = new Date().toISOString();
        const nextOutItem: OutreachRecord = existingOut
          ? {
              ...existingOut,
              status:
                saved.status === "Ready for review" ? "Ready for review" : "Draft",
              activeDraftId: saved.id,
              updatedAt: now,
              timeline: [
                {
                  id: createId("evt"),
                  type: "draft_updated",
                  description: `Saved ${saved.tone.toLowerCase()} email draft (${saved.wordCount} words)`,
                  timestamp: now,
                },
                ...existingOut.timeline,
              ],
            }
          : {
              id: createId("out"),
              founderId: saved.founderId,
              startupId: saved.startupId,
              status:
                saved.status === "Ready for review" ? "Ready for review" : "Draft",
              notes: "",
              nextFollowUpDate: null,
              activeDraftId: saved.id,
              createdAt: now,
              updatedAt: now,
              timeline: [
                {
                  id: createId("evt"),
                  type: "draft_created",
                  description: `Created ${saved.tone.toLowerCase()} email draft`,
                  timestamp: now,
                },
              ],
            };
        const nextOutreach = [
          nextOutItem,
          ...outreach.filter((o) => o.founderId !== saved.founderId),
        ];
        setOutreach(nextOutreach);
        persistDemoIfNeeded({ drafts: nextDrafts, outreach: nextOutreach });

        toast({
          type: "success",
          title: "Email draft saved",
          description: `${saved.wordCount} words (${saved.status}).`,
        });
        return saved;
      } catch (err) {
        toast({
          type: "error",
          title: "Could not save draft",
          description: err instanceof Error ? err.message : "Error",
        });
        return null;
      }
    },
    [drafts, outreach, persistDemoIfNeeded, toast]
  );

  const deleteDraft = useCallback(
    async (draftId: string): Promise<boolean> => {
      try {
        const res = await fetch(
          `/api/email/drafts?id=${encodeURIComponent(draftId)}`,
          { method: "DELETE" }
        );
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || "Failed to delete draft");
        }
        const nextDrafts = drafts.filter((d) => d.id !== draftId);
        setDrafts(nextDrafts);
        persistDemoIfNeeded({ drafts: nextDrafts });
        toast({ type: "info", title: "Draft deleted" });
        return true;
      } catch (err) {
        toast({
          type: "error",
          title: "Delete failed",
          description: err instanceof Error ? err.message : "Error",
        });
        return false;
      }
    },
    [drafts, persistDemoIfNeeded, toast]
  );

  const sendTestEmail = useCallback(
    async (payload: {
      to: string;
      subject: string;
      body: string;
      founderId: string;
      founderName: string;
      startupName: string;
      draftId?: string | null;
      simulateOnly?: boolean;
    }): Promise<TestEmailOutboxItem | null> => {
      try {
        const res = await fetch("/api/email/send-test", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...payload,
            demoProfileEmail: profile.email,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Test send rejected");
        }
        const item: TestEmailOutboxItem = data.item;
        const nextOutbox = [item, ...outbox];
        setOutbox(nextOutbox);

        const now = new Date().toISOString();
        const founder = founders.find((f) => f.id === payload.founderId);
        let nextOutreach = outreach;
        if (founder) {
          const existing = outreach.find((o) => o.founderId === founder.id);
          const updatedRecord: OutreachRecord = existing
            ? {
                ...existing,
                status: "Test sent",
                activeDraftId: payload.draftId ?? existing.activeDraftId,
                updatedAt: now,
                timeline: [
                  {
                    id: createId("evt"),
                    type: "test_sent",
                    description: `${item.status} to ${item.to}`,
                    timestamp: now,
                  },
                  ...existing.timeline,
                ],
              }
            : {
                id: createId("out"),
                founderId: founder.id,
                startupId: founder.startupId,
                status: "Test sent",
                notes: "",
                nextFollowUpDate: null,
                activeDraftId: payload.draftId ?? null,
                createdAt: now,
                updatedAt: now,
                timeline: [
                  {
                    id: createId("evt"),
                    type: "test_sent",
                    description: `${item.status} to ${item.to}`,
                    timestamp: now,
                  },
                ],
              };
          nextOutreach = [
            updatedRecord,
            ...outreach.filter((o) => o.founderId !== founder.id),
          ];
          setOutreach(nextOutreach);
        }

        persistDemoIfNeeded({ outbox: nextOutbox, outreach: nextOutreach });
        toast({
          type: "success",
          title: item.status,
          description: item.safetyNote,
        });
        return item;
      } catch (err) {
        toast({
          type: "error",
          title: "Test send blocked",
          description: err instanceof Error ? err.message : "Safety check failed",
        });
        return null;
      }
    },
    [founders, outbox, outreach, persistDemoIfNeeded, profile.email, toast]
  );

  const saveEmailResearch = useCallback(
    async (payload: {
      founderId: string;
      email: string;
      sourceUrl: string;
      discoveryMethod: FounderRecord["emailDiscoveryMethod"];
      verificationStatus: FounderRecord["emailVerificationStatus"];
      mxRecordsSummary?: string | null;
    }): Promise<boolean> => {
      try {
        const res = await fetch("/api/email/research", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to save email research");

        const nextFounders = founders.map((f) =>
          f.id === payload.founderId
            ? {
                ...f,
                publicEmail: payload.email.toLowerCase(),
                emailAvailability: "User Researched" as const,
                emailDiscoveryMethod: payload.discoveryMethod,
                emailVerificationStatus: payload.verificationStatus,
                emailSourceUrl: payload.sourceUrl,
                mxRecordsSummary: payload.mxRecordsSummary ?? f.mxRecordsSummary,
              }
            : f
        );
        setFounders(nextFounders);

        const currentDemo = readBrowserDemoState();
        persistDemoIfNeeded({
          emailOverrides: {
            ...(currentDemo?.emailOverrides ?? {}),
            [payload.founderId]: {
              publicEmail: payload.email.toLowerCase(),
              emailAvailability: "User Researched",
              emailDiscoveryMethod: payload.discoveryMethod,
              emailVerificationStatus: payload.verificationStatus,
              emailSourceUrl: payload.sourceUrl,
              mxRecordsSummary: payload.mxRecordsSummary ?? null,
            },
          },
        });

        toast({
          type: "success",
          title: "Researched contact saved",
          description: `Recorded ${payload.email} (${payload.verificationStatus}).`,
        });
        return true;
      } catch (err) {
        toast({
          type: "error",
          title: "Could not save contact research",
          description: err instanceof Error ? err.message : "Error",
        });
        return false;
      }
    },
    [founders, persistDemoIfNeeded, toast]
  );

  const addCustomStartup = useCallback(
    async (payload: {
      startupName: string;
      officialWebsite: string;
      industry: string;
      subSector: string;
      headquarters: string;
      description: string;
      stage: string;
      technologies: string[];
      hiringRelevance: string;
      sourceUrl: string;
      founderName: string;
      founderRole: string;
      founderBackground: string;
      founderProfileUrl?: string;
    }): Promise<boolean> => {
      try {
        const res = await fetch("/api/startups", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to add startup");
        const nextStartups = [data.startup as StartupRecord, ...startups];
        const nextFounders = [data.founder as FounderRecord, ...founders];
        setStartups(nextStartups);
        setFounders(nextFounders);

        const currentDemo = readBrowserDemoState();
        persistDemoIfNeeded({
          customStartups: [data.startup, ...(currentDemo?.customStartups ?? [])],
          customFounders: [data.founder, ...(currentDemo?.customFounders ?? [])],
        });

        toast({
          type: "success",
          title: "Startup & founder added",
          description: `${data.startup.name} added with source citation.`,
        });
        await runMatching();
        return true;
      } catch (err) {
        toast({
          type: "error",
          title: "Could not add startup",
          description: err instanceof Error ? err.message : "Validation error",
        });
        return false;
      }
    },
    [founders, persistDemoIfNeeded, runMatching, startups, toast]
  );

  const deleteCustomStartup = useCallback(
    async (startupId: string): Promise<boolean> => {
      try {
        const res = await fetch(
          `/api/startups?id=${encodeURIComponent(startupId)}`,
          { method: "DELETE" }
        );
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Failed to delete startup");
        }

        const nextStartups = startups.filter((s) => s.id !== startupId);
        const nextFounders = founders.filter((f) => f.startupId !== startupId);
        const nextOutreach = outreach.filter((o) => o.startupId !== startupId);
        const nextDrafts = drafts.filter((d) => d.startupId !== startupId);

        setStartups(nextStartups);
        setFounders(nextFounders);
        setOutreach(nextOutreach);
        setDrafts(nextDrafts);

        const currentDemo = readBrowserDemoState();
        persistDemoIfNeeded({
          customStartups: (currentDemo?.customStartups ?? []).filter(
            (s) => s.id !== startupId
          ),
          customFounders: (currentDemo?.customFounders ?? []).filter(
            (f) => f.startupId !== startupId
          ),
          outreach: nextOutreach,
          drafts: nextDrafts,
        });

        toast({
          type: "info",
          title: "Custom startup removed",
          description: "Deleted custom startup and its associated founder record.",
        });
        await runMatching();
        return true;
      } catch (err) {
        toast({
          type: "error",
          title: "Could not delete startup",
          description: err instanceof Error ? err.message : "Delete failed",
        });
        return false;
      }
    },
    [drafts, founders, outreach, persistDemoIfNeeded, runMatching, startups, toast]
  );

  const updateCustomStartup = useCallback(
    async (payload: {
      id: string;
      startupName?: string;
      officialWebsite?: string;
      industry?: string;
      subSector?: string;
      headquarters?: string;
      description?: string;
      stage?: string;
      technologies?: string[];
      hiringRelevance?: string;
      sourceUrl?: string;
      founderName?: string;
      founderRole?: string;
      founderBackground?: string;
      founderProfileUrl?: string;
    }): Promise<boolean> => {
      try {
        const res = await fetch("/api/startups", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to update startup");

        const updatedStartup = data.startup as StartupRecord;
        const updatedFounder = data.founder as FounderRecord | null;

        const nextStartups = startups.map((s) =>
          s.id === updatedStartup.id ? updatedStartup : s
        );
        const nextFounders = updatedFounder
          ? founders.map((f) => (f.id === updatedFounder.id ? updatedFounder : f))
          : founders;

        setStartups(nextStartups);
        setFounders(nextFounders);

        const currentDemo = readBrowserDemoState();
        persistDemoIfNeeded({
          customStartups: (currentDemo?.customStartups ?? []).map((s) =>
            s.id === updatedStartup.id ? updatedStartup : s
          ),
          customFounders: updatedFounder
            ? (currentDemo?.customFounders ?? []).map((f) =>
                f.id === updatedFounder.id ? updatedFounder : f
              )
            : currentDemo?.customFounders ?? [],
        });

        toast({
          type: "success",
          title: "Custom startup updated",
          description: `${updatedStartup.name} changes saved.`,
        });
        await runMatching();
        return true;
      } catch (err) {
        toast({
          type: "error",
          title: "Could not update startup",
          description: err instanceof Error ? err.message : "Update failed",
        });
        return false;
      }
    },
    [founders, persistDemoIfNeeded, runMatching, startups, toast]
  );

  const updateSettings = useCallback(
    async (next: AppSettings): Promise<boolean> => {
      try {
        const res = await fetch("/api/settings", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(next),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to save settings");
        const saved: AppSettings = data.settings ?? next;
        setSettings(saved);
        persistDemoIfNeeded({ settings: saved });
        toast({
          type: "success",
          title: "Settings updated",
          description: "Recalculating match rankings with your updated weights.",
        });
        await runMatching(
          profile,
          saved.matchingWeights,
          saved.enableLocalEmbeddings
        );
        return true;
      } catch (err) {
        toast({
          type: "error",
          title: "Settings save failed",
          description: err instanceof Error ? err.message : "Error",
        });
        return false;
      }
    },
    [persistDemoIfNeeded, profile, runMatching, toast]
  );

  const resetDemoWorkspace = useCallback(async () => {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(DEMO_STORAGE_KEY);
    }
    try {
      const res = await fetch("/api/auth/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reset: true }),
      });
      if (!res.ok) {
        throw new Error("Could not reset server demo state");
      }
      setProfile(SAMPLE_DEMO_PROFILE);
      setSettings(DEFAULT_APP_SETTINGS);
      setStartups(SEED_STARTUPS);
      setFounders(SEED_FOUNDERS);
      setDrafts([]);
      setOutbox([]);
      setOutreach([]);
      toast({
        type: "info",
        title: "Demo workspace reset",
        description: "Restored default sample profile and verified startup directory.",
      });
      await runMatching(
        SAMPLE_DEMO_PROFILE,
        DEFAULT_APP_SETTINGS.matchingWeights,
        DEFAULT_APP_SETTINGS.enableLocalEmbeddings
      );
    } catch (err) {
      toast({
        type: "error",
        title: "Reset failed",
        description: err instanceof Error ? err.message : "Could not reset Demo workspace",
      });
    }
  }, [runMatching, toast]);

  const value = useMemo<FoundrReachContextValue>(
    () => ({
      loading,
      error,
      mode,
      user,
      profile,
      settings,
      startups,
      founders,
      matches,
      matchEngineUsed,
      matchingLoading,
      drafts,
      outbox,
      outreach,
      emailSafety,
      refreshAll,
      runMatching,
      updateProfile,
      saveDraft,
      deleteDraft,
      sendTestEmail,
      upsertOutreach,
      deleteOutreach,
      saveEmailResearch,
      addCustomStartup,
      deleteCustomStartup,
      updateCustomStartup,
      updateSettings,
      resetDemoWorkspace,
    }),
    [
      addCustomStartup,
      deleteCustomStartup,
      deleteDraft,
      deleteOutreach,
      drafts,
      emailSafety,
      error,
      founders,
      loading,
      matchEngineUsed,
      matches,
      matchingLoading,
      mode,
      outbox,
      outreach,
      profile,
      refreshAll,
      resetDemoWorkspace,
      runMatching,
      saveDraft,
      saveEmailResearch,
      sendTestEmail,
      settings,
      startups,
      updateCustomStartup,
      updateProfile,
      updateSettings,
      upsertOutreach,
      user,
    ]
  );

  return (
    <FoundrReachContext.Provider value={value}>
      {children}
    </FoundrReachContext.Provider>
  );
}

export function useFoundrReach() {
  const ctx = useContext(FoundrReachContext);
  if (!ctx) {
    throw new Error("useFoundrReach must be used inside FoundrReachProvider");
  }
  return ctx;
}
