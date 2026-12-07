"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Eye,
  Loader2,
  Mail,
  RefreshCw,
  Save,
  Send,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useFoundrReach } from "@/hooks/use-foundrreach";
import { countWords, formatDateTimeShort } from "@/lib/utils";
import type { EmailTone, GroundedFact } from "@/types";

function EmailStudioInner() {
  const searchParams = useSearchParams();
  const requestedFounderId = searchParams.get("founderId");

  const {
    loading,
    error,
    matches,
    profile,
    settings,
    drafts,
    outbox,
    emailSafety,
    refreshAll,
    saveDraft,
    deleteDraft,
    sendTestEmail,
  } = useFoundrReach();

  const [manualFounderId, setManualFounderId] = useState<string | null>(null);
  const effectiveFounderId = useMemo(() => {
    if (manualFounderId && matches.some((m) => m.founder.id === manualFounderId)) {
      return manualFounderId;
    }
    if (requestedFounderId && matches.some((m) => m.founder.id === requestedFounderId)) {
      return requestedFounderId;
    }
    return matches[0]?.founder.id ?? "";
  }, [manualFounderId, matches, requestedFounderId]);

  const [tone, setTone] = useState<EmailTone>(settings.defaultEmailTone);
  const [activeDraftId, setActiveDraftId] = useState<string | null>(null);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [factsUsed, setFactsUsed] = useState<GroundedFact[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [isFallback, setIsFallback] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [sendingTest, setSendingTest] = useState(false);
  const [manualRecipient, setManualRecipient] = useState<string | null>(null);
  const [deleteDialogId, setDeleteDialogId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("edit");
  const skipNextAutoLoadRef = useRef(false);

  const testRecipient = manualRecipient || profile.email;

  const selectedMatch = useMemo(
    () => matches.find((m) => m.founder.id === effectiveFounderId) ?? matches[0],
    [matches, effectiveFounderId]
  );

  const loadFounderDraftOrGenerate = useCallback(
    async (founderId: string, chosenTone: EmailTone, forceGenerate = false) => {
      if (!founderId) return;
      if (!forceGenerate) {
        const existing = drafts.find((d) => d.founderId === founderId);
        if (existing) {
          setActiveDraftId(existing.id);
          setTone(existing.tone);
          setSubject(existing.subject);
          setBody(existing.body);
          setFactsUsed(existing.factsUsed);
          setWarnings(existing.warnings);
          setIsFallback(existing.isFallback);
          return;
        }
      }

      setGenerating(true);
      setGenerateError(null);
      try {
        const res = await fetch("/api/email/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            founderId,
            tone: chosenTone,
            profile,
            preferredWordTarget: settings.preferredWordTarget,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setGenerateError(data.error || "Could not generate cold email draft.");
          return;
        }
        if (data.generated) {
          setActiveDraftId(null);
          setSubject(data.generated.subject);
          setBody(data.generated.body);
          setFactsUsed(data.generated.factsUsed ?? []);
          setWarnings(data.generated.warnings ?? []);
          setIsFallback(Boolean(data.generated.isFallback));
        }
      } catch {
        setGenerateError("Network error while generating email draft.");
      } finally {
        setGenerating(false);
      }
    },
    [drafts, profile, settings.preferredWordTarget]
  );

  useEffect(() => {
    if (!effectiveFounderId) return;
    if (skipNextAutoLoadRef.current) {
      skipNextAutoLoadRef.current = false;
      return;
    }
    let cancelled = false;
    void (async () => {
      await Promise.resolve();
      if (!cancelled) {
        await loadFounderDraftOrGenerate(effectiveFounderId, settings.defaultEmailTone, false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // Run only when effectiveFounderId resolves or switches
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveFounderId]);

  const wordCount = countWords(body);
  const wordLengthGood = wordCount >= 70 && wordCount <= 165;

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (error) {
    return (
      <Card className="border-red-200 bg-red-50/40">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-red-900">
            <AlertCircle className="h-5 w-5" />
            Unable to load Email Studio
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

  if (matches.length === 0) {
    return (
      <EmptyState
        icon={Mail}
        title="No target founders available"
        description="Explore the Indian Startup or Founder Directory first to load target founders for email generation."
        actions={
          <Link href="/founders">
            <Button variant="outline">Browse Founder Directory</Button>
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Grounded Email Studio
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Generate concise, fact-checked cold emails built only from verified profile and startup attributes, then safely test-send to yourself.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <Card>
            <CardHeader>
              <div className="grid gap-3 sm:grid-cols-12 sm:items-end">
                <div className="space-y-1.5 sm:col-span-7">
                  <Label htmlFor="studio-founder">Target Founder</Label>
                  <Select
                    value={effectiveFounderId}
                    onValueChange={(val) => setManualFounderId(val)}
                  >
                    <SelectTrigger id="studio-founder">
                      <SelectValue placeholder="Choose founder..." />
                    </SelectTrigger>
                    <SelectContent>
                      {matches.map((m) => (
                        <SelectItem key={m.founder.id} value={m.founder.id}>
                          {m.founder.fullName} ({m.startup.name} - {m.score.overall}%)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5 sm:col-span-3">
                  <Label htmlFor="studio-tone">Tone</Label>
                  <Select
                    value={tone}
                    onValueChange={(val) => {
                      const nextTone = val as EmailTone;
                      setTone(nextTone);
                      if (effectiveFounderId) {
                        void loadFounderDraftOrGenerate(effectiveFounderId, nextTone, true);
                      }
                    }}
                  >
                    <SelectTrigger id="studio-tone">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Professional">Professional</SelectItem>
                      <SelectItem value="Friendly">Friendly</SelectItem>
                      <SelectItem value="Direct">Direct</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="sm:col-span-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    disabled={generating || !effectiveFounderId}
                    onClick={() =>
                      void loadFounderDraftOrGenerate(effectiveFounderId, tone, true)
                    }
                  >
                    <RefreshCw
                      className={`h-4 w-4 ${generating ? "animate-spin" : ""}`}
                    />
                    Regenerate
                  </Button>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {generateError && (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-900"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {generateError}
                </div>
              )}

              {warnings.length > 0 && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                    <div className="space-y-1">
                      <p className="font-semibold">
                        {isFallback
                          ? "Transparent Fallback Draft Generated"
                          : "Grounding & Review Notes"}
                      </p>
                      <ul className="list-disc space-y-0.5 pl-4">
                        {warnings.map((w, idx) => (
                          <li key={idx}>{w}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <TabsList>
                    <TabsTrigger value="edit">Edit Draft</TabsTrigger>
                    <TabsTrigger value="preview">
                      <Eye className="mr-1.5 h-3.5 w-3.5" />
                      Preview
                    </TabsTrigger>
                  </TabsList>

                  <Badge variant={wordLengthGood ? "success" : "warning"}>
                    {wordCount} words (target 80-150)
                  </Badge>
                </div>

                <TabsContent value="edit" className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="draft-subject">Subject Line</Label>
                    <Input
                      id="draft-subject"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="Subject line..."
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="draft-body">Email Body</Label>
                    <Textarea
                      id="draft-body"
                      rows={11}
                      value={body}
                      onChange={(e) => setBody(e.target.value)}
                      className="leading-relaxed"
                    />
                  </div>
                </TabsContent>

                <TabsContent value="preview">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 space-y-3">
                    <div className="border-b border-slate-200 pb-3 text-xs text-slate-600 space-y-1">
                      <p>
                        <strong>Target Founder:</strong>{" "}
                        {selectedMatch?.founder.fullName} ({selectedMatch?.startup.name})
                      </p>
                      <p>
                        <strong>Subject:</strong>{" "}
                        <span className="font-semibold text-slate-900">{subject}</span>
                      </p>
                    </div>
                    <div className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
                      {body}
                    </div>
                  </div>
                </TabsContent>
              </Tabs>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={saving || !selectedMatch}
                    onClick={async () => {
                      if (!selectedMatch) return;
                      setSaving(true);
                      try {
                        const saved = await saveDraft({
                          id: activeDraftId ?? undefined,
                          founderId: selectedMatch.founder.id,
                          startupId: selectedMatch.startup.id,
                          tone,
                          subject,
                          body,
                          wordCount,
                          factsUsed,
                          warnings,
                          isFallback,
                          status: "Draft",
                        });
                        if (saved) setActiveDraftId(saved.id);
                      } finally {
                        setSaving(false);
                      }
                    }}
                  >
                    <Save className="h-4 w-4" />
                    Save Draft
                  </Button>

                  <Button
                    type="button"
                    variant="secondary"
                    disabled={saving || !selectedMatch}
                    onClick={async () => {
                      if (!selectedMatch) return;
                      setSaving(true);
                      try {
                        const saved = await saveDraft({
                          id: activeDraftId ?? undefined,
                          founderId: selectedMatch.founder.id,
                          startupId: selectedMatch.startup.id,
                          tone,
                          subject,
                          body,
                          wordCount,
                          factsUsed,
                          warnings,
                          isFallback,
                          status: "Ready for review",
                        });
                        if (saved) setActiveDraftId(saved.id);
                      } finally {
                        setSaving(false);
                      }
                    }}
                  >
                    <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                    Mark Ready for Review
                  </Button>
                </div>

                {activeDraftId && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-red-700 hover:bg-red-50 hover:text-red-800"
                    onClick={() => setDeleteDialogId(activeDraftId)}
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete Draft
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Test-Send Outbox History ({outbox.length})</CardTitle>
              <CardDescription>
                Every test email attempt is logged here with its delivery mode and recipient safety audit note.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {outbox.length === 0 ? (
                <p className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                  No test emails sent or simulated yet. Use the Safe Test-Send panel to test a draft to yourself.
                </p>
              ) : (
                <div className="space-y-3">
                  {outbox.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-lg border border-slate-200 bg-slate-50/60 p-3.5 text-xs space-y-1.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900">
                          {item.subject}
                        </span>
                        <Badge
                          variant={
                            item.deliveryMode === "smtp" ? "success" : "warning"
                          }
                        >
                          {item.status}
                        </Badge>
                      </div>
                      <p className="text-slate-600">
                        Draft for <strong>{item.founderName}</strong> ({item.startupName}) | Recipient:{" "}
                        <span className="font-mono">{item.to}</span> |{" "}
                        {formatDateTimeShort(item.sentAt)}
                      </p>
                      <p className="text-[11px] text-slate-500">{item.safetyNote}</p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6 lg:col-span-4">
          {/* Transparent Personalization-Facts Panel */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle>Transparent Personalization Facts</CardTitle>
                <Badge variant="blue">{factsUsed.length} verified facts</Badge>
              </div>
              <CardDescription>
                Grounded strictly in your profile and verified startup/founder records — no fabricated experiences or achievements.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {factsUsed.length === 0 ? (
                <p className="rounded-lg border border-dashed border-slate-200 p-4 text-xs text-slate-500">
                  No verified personalization facts extracted yet. Select a founder or add background details in your profile.
                </p>
              ) : (
                factsUsed.map((fact, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-800">{fact.label}</span>
                      <Badge variant="outline" className="text-[10px]">
                        {fact.source}
                      </Badge>
                    </div>
                    <p className="mt-1 text-slate-700">{fact.value}</p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Email Discovery Metadata & Verification Status Panel */}
          {selectedMatch && (
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-base">
                    Contact Discovery & Verification
                  </CardTitle>
                  <Badge
                    variant={
                      selectedMatch.founder.emailVerificationStatus === "MX Validated" ||
                      selectedMatch.founder.emailVerificationStatus === "Provider Verified"
                        ? "success"
                        : selectedMatch.founder.emailVerificationStatus === "Risky"
                        ? "destructive"
                        : selectedMatch.founder.emailVerificationStatus === "Syntax Valid"
                        ? "blue"
                        : "secondary"
                    }
                  >
                    {selectedMatch.founder.emailVerificationStatus}
                  </Badge>
                </div>
                <CardDescription>
                  Email provenance for {selectedMatch.founder.fullName}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-xs text-slate-700">
                <p>
                  <strong>Availability:</strong>{" "}
                  {selectedMatch.founder.emailAvailability}
                </p>
                <p>
                  <strong>Recorded Contact:</strong>{" "}
                  {selectedMatch.founder.publicEmail ? (
                    <span className="font-mono text-slate-900">
                      {selectedMatch.founder.publicEmail}
                    </span>
                  ) : (
                    "Unavailable"
                  )}
                </p>
                <p>
                  <strong>Discovery Method:</strong>{" "}
                  {selectedMatch.founder.emailDiscoveryMethod}
                </p>
                {selectedMatch.founder.mxRecordsSummary && (
                  <p className="font-mono text-[11px] text-slate-600">
                    MX: {selectedMatch.founder.mxRecordsSummary}
                  </p>
                )}
                {selectedMatch.founder.emailSourceUrl && (
                  <p>
                    <strong>Source:</strong>{" "}
                    <a
                      href={selectedMatch.founder.emailSourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-primary hover:underline"
                    >
                      {selectedMatch.founder.emailSourceUrl.replace(/^https?:\/\//, "")}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </p>
                )}
                <p className="rounded-md border border-amber-200 bg-amber-50/70 p-2 text-[11px] text-amber-950">
                  MX validation confirms domain mail acceptance; it does not verify an individual mailbox exists.
                </p>
                <Link
                  href={`/founders/${selectedMatch.founder.id}`}
                  className="inline-block pt-1 font-medium text-primary hover:underline"
                >
                  Open MX verification & research panel →
                </Link>
              </CardContent>
            </Card>
          )}

          <Card className="border-emerald-200/80">
            <CardHeader>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-emerald-700" />
                <CardTitle>Safe Test-Send Workflow</CardTitle>
              </div>
              <CardDescription>
                Never emails real founders. Server enforces{" "}
                <code className="font-mono text-xs">TEST_EMAIL_TO</code> allowlist.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700 space-y-1">
                <p>
                  <strong>SMTP Status:</strong>{" "}
                  {emailSafety.smtpConfigured ? "Configured" : "Not configured (Simulated mode)"}
                </p>
                <p>
                  <strong>TEST_EMAIL_TO:</strong>{" "}
                  {emailSafety.testEmailToConfigured
                    ? emailSafety.maskedTestEmailTo
                    : "Not set in .env"}
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="test-recipient">Your Test Email Recipient</Label>
                <div className="flex gap-2">
                  <Input
                    id="test-recipient"
                    type="email"
                    value={manualRecipient ?? ""}
                    onChange={(e) => setManualRecipient(e.target.value || null)}
                    placeholder={profile.email}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setManualRecipient(null)}
                    disabled={!manualRecipient}
                  >
                    Use profile email
                  </Button>
                </div>
                <p className="text-[11px] text-slate-500">
                  Sending is restricted to your configured{" "}
                  <code className="font-mono">TEST_EMAIL_TO</code>{" "}
                  (or your demo profile email in simulated mode). Any other address is rejected with HTTP 403.
                  Current recipient:{" "}
                  <span className="font-mono text-slate-900">{testRecipient}</span>
                </p>
              </div>

              <Button
                type="button"
                className="w-full"
                variant={emailSafety.smtpConfigured ? "success" : "default"}
                disabled={sendingTest || !selectedMatch || !subject.trim() || !body.trim()}
                onClick={async () => {
                  if (!selectedMatch) return;
                  setSendingTest(true);
                  try {
                    await sendTestEmail({
                      to: testRecipient,
                      subject,
                      body,
                      founderId: selectedMatch.founder.id,
                      founderName: selectedMatch.founder.fullName,
                      startupName: selectedMatch.startup.name,
                      draftId: activeDraftId,
                      simulateOnly: !emailSafety.smtpConfigured,
                    });
                  } finally {
                    setSendingTest(false);
                  }
                }}
              >
                {sendingTest ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Processing safe test send...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    {emailSafety.smtpConfigured
                      ? "Send Test Email via SMTP"
                      : "Simulate Test Send to Outbox"}
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Saved Drafts ({drafts.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {drafts.length === 0 ? (
                <p className="text-xs text-slate-500">No drafts saved yet.</p>
              ) : (
                drafts.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      if (d.founderId !== effectiveFounderId) {
                        skipNextAutoLoadRef.current = true;
                      }
                      setManualFounderId(d.founderId);
                      setActiveDraftId(d.id);
                      setTone(d.tone);
                      setSubject(d.subject);
                      setBody(d.body);
                      setFactsUsed(d.factsUsed);
                      setWarnings(d.warnings);
                      setIsFallback(d.isFallback);
                    }}
                    className="flex w-full items-start justify-between gap-2 rounded-lg border border-slate-200 p-2.5 text-left text-xs hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-900">
                        {d.subject}
                      </p>
                      <p className="text-slate-500">
                        {d.tone} | {d.wordCount} words
                      </p>
                    </div>
                    <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                  </button>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteDialogId)}
        onOpenChange={(open) => {
          if (!open) setDeleteDialogId(null);
        }}
        title="Delete saved email draft?"
        description="This permanently removes this draft from your saved email drafts."
        confirmLabel="Delete draft"
        onConfirm={async () => {
          if (deleteDialogId) {
            const deleted = await deleteDraft(deleteDialogId);
            if (deleted) {
              setActiveDraftId(null);
            }
          }
        }}
      />
    </div>
  );
}

export default function EmailStudioPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <div className="space-y-2">
            <Skeleton className="h-9 w-56" />
            <Skeleton className="h-4 w-96 max-w-full" />
          </div>
          <div className="grid gap-6 lg:grid-cols-12">
            <Skeleton className="h-96 lg:col-span-8" />
            <Skeleton className="h-80 lg:col-span-4" />
          </div>
        </div>
      }
    >
      <EmailStudioInner />
    </Suspense>
  );
}
