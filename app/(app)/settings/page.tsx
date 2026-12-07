"use client";

import React, { useState } from "react";
import { AlertCircle, Loader2, RefreshCw, RotateCcw, Save, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { DEFAULT_WEIGHTS } from "@/lib/scoring/categories";
import { useFoundrReach } from "@/hooks/use-foundrreach";
import type { AppSettings, EmailSafetyConfig, EmailTone } from "@/types";

function SettingsFormContent({
  initialSettings,
  mode,
  emailSafety,
  matchEngineUsed,
  onSave,
  onResetDemo,
}: {
  initialSettings: AppSettings;
  mode: "demo" | "supabase";
  emailSafety: EmailSafetyConfig;
  matchEngineUsed: string | null;
  onSave: (next: AppSettings) => Promise<boolean>;
  onResetDemo: () => void;
}) {
  const [form, setForm] = useState<AppSettings>(initialSettings);
  const [saving, setSaving] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const totalRawWeight =
    form.matchingWeights.semantic +
    form.matchingWeights.skills +
    form.matchingWeights.industryInterest +
    form.matchingWeights.locationCareer;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(form);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Workspace Settings
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Tune AI matching weights, email generation defaults, and inspect safety guardrails.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>AI Matching Engine Weights</CardTitle>
                <CardDescription>
                  Weights are normalized automatically (current sum:{" "}
                  {totalRawWeight.toFixed(2)}). Default: 0.50 semantic, 0.25 skills,
                  0.15 industry/interest, 0.10 location/career.
                </CardDescription>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setForm({
                    ...form,
                    matchingWeights: { ...DEFAULT_WEIGHTS },
                  })
                }
              >
                Reset Default Weights
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-1.5">
                <Label htmlFor="w-semantic">Semantic Similarity</Label>
                <Input
                  id="w-semantic"
                  type="number"
                  step="0.05"
                  min={0}
                  max={1}
                  value={form.matchingWeights.semantic}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      matchingWeights: {
                        ...form.matchingWeights,
                        semantic: Number(e.target.value) || 0,
                      },
                    })
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="w-skills">Skill Overlap</Label>
                <Input
                  id="w-skills"
                  type="number"
                  step="0.05"
                  min={0}
                  max={1}
                  value={form.matchingWeights.skills}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      matchingWeights: {
                        ...form.matchingWeights,
                        skills: Number(e.target.value) || 0,
                      },
                    })
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="w-industry">Industry & Interests</Label>
                <Input
                  id="w-industry"
                  type="number"
                  step="0.05"
                  min={0}
                  max={1}
                  value={form.matchingWeights.industryInterest}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      matchingWeights: {
                        ...form.matchingWeights,
                        industryInterest: Number(e.target.value) || 0,
                      },
                    })
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="w-location">Location & Career Fit</Label>
                <Input
                  id="w-location"
                  type="number"
                  step="0.05"
                  min={0}
                  max={1}
                  value={form.matchingWeights.locationCareer}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      matchingWeights: {
                        ...form.matchingWeights,
                        locationCareer: Number(e.target.value) || 0,
                      },
                    })
                  }
                />
              </div>
            </div>

            {totalRawWeight <= 0 && (
              <p
                role="alert"
                className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900"
              >
                All weights are currently 0. Saving will fall back to default 50/25/15/10 scoring weights.
              </p>
            )}

            <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-4">
              <div>
                <p className="text-sm font-medium text-slate-900">
                  Enable Local Transformers.js Embeddings (all-MiniLM-L6-v2)
                </p>
                <p className="text-xs text-slate-600">
                  When disabled or unavailable offline, cleanly uses deterministic TF-IDF cosine similarity. Current active engine:{" "}
                  <code className="font-mono">{matchEngineUsed ?? "none"}</code>
                </p>
              </div>
              <Switch
                checked={form.enableLocalEmbeddings}
                onCheckedChange={(checked) =>
                  setForm({ ...form, enableLocalEmbeddings: checked })
                }
                aria-label="Enable local embeddings"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Email Studio Defaults</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="def-tone">Default Cold-Email Tone</Label>
              <Select
                value={form.defaultEmailTone}
                onValueChange={(val) =>
                  setForm({ ...form, defaultEmailTone: val as EmailTone })
                }
              >
                <SelectTrigger id="def-tone">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Professional">Professional</SelectItem>
                  <SelectItem value="Friendly">Friendly</SelectItem>
                  <SelectItem value="Direct">Direct</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="def-words">Preferred Word Target (80-150 recommended)</Label>
              <Input
                id="def-words"
                type="number"
                min={60}
                max={220}
                value={form.preferredWordTarget}
                onChange={(e) =>
                  setForm({
                    ...form,
                    preferredWordTarget: Number(e.target.value) || 115,
                  })
                }
              />
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Save Settings
              </>
            )}
          </Button>
        </div>
      </form>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-700" />
            <CardTitle>Runtime Safety & Mode Diagnostics</CardTitle>
          </div>
          <CardDescription>
            Environment secrets stay server-side only and are never exposed to the client.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-xs">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-slate-200 p-3">
              <span className="text-slate-500">Storage Mode</span>
              <p className="mt-1 font-semibold text-slate-900">
                {mode === "supabase" ? "Supabase PostgreSQL" : "Demo Mode (Browser + Local)"}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <span className="text-slate-500">SMTP Transport</span>
              <p className="mt-1 font-semibold text-slate-900">
                {emailSafety.smtpConfigured ? "Configured" : "Simulated Outbox Only"}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <span className="text-slate-500">TEST_EMAIL_TO Allowlist</span>
              <p className="mt-1 font-semibold text-slate-900">
                {emailSafety.maskedTestEmailTo || "Not configured in .env"}
              </p>
            </div>
          </div>

          {mode === "demo" && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <div>
                <p className="font-semibold text-slate-900">Reset Demo Workspace</p>
                <p className="text-slate-600">
                  Clears browser-persisted drafts, outreach history, custom entries, and restores the starter profile.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => setConfirmReset(true)}
              >
                <RotateCcw className="h-4 w-4" />
                Reset Demo State
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={confirmReset}
        onOpenChange={setConfirmReset}
        title="Reset all Demo Mode workspace data?"
        description="This clears local drafts, outbox history, outreach statuses, and profile edits stored in your browser."
        confirmLabel="Reset workspace"
        onConfirm={onResetDemo}
      />
    </div>
  );
}

export default function SettingsPage() {
  const {
    loading,
    error,
    mode,
    settings,
    emailSafety,
    matchEngineUsed,
    updateSettings,
    resetDemoWorkspace,
    refreshAll,
  } = useFoundrReach();

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-9 w-56" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-44 w-full" />
      </div>
    );
  }

  if (error) {
    return (
      <Card className="border-red-200 bg-red-50/40">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-red-900">
            <AlertCircle className="h-5 w-5" />
            Unable to load workspace settings
          </CardTitle>
          <CardDescription className="text-red-800">{error}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button type="button" variant="outline" onClick={() => void refreshAll()}>
            <RefreshCw className="h-4 w-4" />
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <SettingsFormContent
      key={JSON.stringify(settings)}
      initialSettings={settings}
      mode={mode}
      emailSafety={emailSafety}
      matchEngineUsed={matchEngineUsed}
      onSave={updateSettings}
      onResetDemo={resetDemoWorkspace}
    />
  );
}
