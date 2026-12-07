"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Loader2,
  SearchCheck,
  ShieldAlert,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useFoundrReach } from "@/hooks/use-foundrreach";
import type { EmailVerificationResult, FounderRecord, StartupRecord } from "@/types";

export function EmailResearchPanel({
  founder,
  startup,
}: {
  founder: FounderRecord;
  startup: StartupRecord;
}) {
  const { saveEmailResearch } = useFoundrReach();
  const [email, setEmail] = useState(founder.publicEmail ?? "");
  const [sourceUrl, setSourceUrl] = useState(
    founder.emailSourceUrl ?? startup.officialWebsite
  );
  const [discoveryMethod, setDiscoveryMethod] = useState<
    FounderRecord["emailDiscoveryMethod"]
  >(
    founder.emailDiscoveryMethod === "Unavailable"
      ? "Manual Research"
      : founder.emailDiscoveryMethod
  );
  const [checking, setChecking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [verification, setVerification] = useState<EmailVerificationResult | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);

  const handleVerify = async () => {
    setError(null);
    if (!email.trim()) {
      setError("Enter an email address to run syntax and DNS MX validation.");
      return;
    }
    setChecking(true);
    try {
      const res = await fetch("/api/email/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Verification check failed.");
        return;
      }
      setVerification(data.verification);
    } catch {
      setError("Network error while verifying email.");
    } finally {
      setChecking(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !sourceUrl.trim()) {
      setError("Both email address and official source URL are required.");
      return;
    }

    setSaving(true);
    try {
      let currentVerification = verification;
      if (!currentVerification || currentVerification.email !== email.trim().toLowerCase()) {
        const res = await fetch("/api/email/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Email syntax or verification check failed.");
          return;
        }
        currentVerification = data.verification;
        setVerification(data.verification);
      }

      const ok = await saveEmailResearch({
        founderId: founder.id,
        email: email.trim(),
        sourceUrl: sourceUrl.trim(),
        discoveryMethod,
        verificationStatus: currentVerification?.status ?? "Unknown",
        mxRecordsSummary:
          currentVerification?.mxHosts.slice(0, 3).join(", ") || null,
      });
      if (!ok) {
        setError("Check that both email and source URL are valid before saving.");
      }
    } catch {
      setError("Network error while verifying or saving contact research.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>Email Discovery & Verification Workflow</CardTitle>
            <CardDescription>
              Record verified public contact sources and inspect syntax + DNS MX records.
            </CardDescription>
          </div>
          <Badge variant="outline">{founder.emailAvailability}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="rounded-lg border border-amber-200 bg-amber-50/80 p-3 text-xs leading-relaxed text-amber-950">
          <div className="flex items-start gap-2">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <div>
              <strong>Verification Honesty Notice:</strong> FoundrReach never guesses
              personal founder emails. MX validation confirms the domain accepts mail;
              it does not prove an individual mailbox exists. Test sends always remain
              locked to your own <code className="font-mono">TEST_EMAIL_TO</code>.
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-slate-800">
              Stored Email Discovery Metadata
            </span>
            <Badge
              variant={
                founder.emailVerificationStatus === "MX Validated" ||
                founder.emailVerificationStatus === "Provider Verified"
                  ? "success"
                  : founder.emailVerificationStatus === "Risky"
                  ? "destructive"
                  : founder.emailVerificationStatus === "Syntax Valid"
                  ? "blue"
                  : "secondary"
              }
            >
              {founder.emailVerificationStatus}
            </Badge>
          </div>
          <p className="text-slate-600">
            <strong>Stored Contact:</strong>{" "}
            {founder.publicEmail ? (
              <span className="font-mono text-slate-900">{founder.publicEmail}</span>
            ) : (
              "Unavailable in public sources"
            )}{" "}
            | <strong>Method:</strong> {founder.emailDiscoveryMethod}
          </p>
          {founder.mxRecordsSummary && (
            <p className="font-mono text-[11px] text-slate-600">
              MX Summary: {founder.mxRecordsSummary}
            </p>
          )}
          {founder.emailSourceUrl && (
            <p className="text-slate-600">
              <strong>Source:</strong>{" "}
              <a
                href={founder.emailSourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-primary hover:underline"
              >
                {founder.emailSourceUrl.replace(/^https?:\/\//, "")}
                <ExternalLink className="h-3 w-3" />
              </a>
            </p>
          )}
        </div>

        <form onSubmit={handleSave} noValidate className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="research-email">Contact Email Address</Label>
              <div className="flex gap-2">
                <Input
                  id="research-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="contact@company.com"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleVerify}
                  disabled={checking}
                >
                  {checking ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <SearchCheck className="h-4 w-4" />
                  )}
                  Check MX
                </Button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="research-method">Discovery Method</Label>
              <Select
                value={discoveryMethod}
                onValueChange={(val) =>
                  setDiscoveryMethod(val as FounderRecord["emailDiscoveryMethod"])
                }
              >
                <SelectTrigger id="research-method">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Official Website">Official Website</SelectItem>
                  <SelectItem value="Careers Page">Careers Page</SelectItem>
                  <SelectItem value="Public Press / Directory">
                    Public Press / Directory
                  </SelectItem>
                  <SelectItem value="Manual Research">Manual Research</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="research-source">Official Public Source URL *</Label>
            <Input
              id="research-source"
              type="url"
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              placeholder="https://company.com/contact"
              required
            />
          </div>

          {verification && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-slate-900">
                  DNS & Syntax Inspection Result
                </span>
                <Badge
                  variant={
                    verification.status === "MX Validated"
                      ? "success"
                      : verification.status === "Risky"
                      ? "destructive"
                      : "blue"
                  }
                >
                  {verification.status}
                </Badge>
              </div>
              <div className="grid gap-2 sm:grid-cols-3 text-slate-700">
                <div>
                  Syntax valid:{" "}
                  <strong>{verification.syntaxValid ? "Yes" : "No"}</strong>
                </div>
                <div>
                  MX records found:{" "}
                  <strong>{verification.hasMxRecords ? "Yes" : "No"}</strong>
                </div>
                <div>
                  Role inbox:{" "}
                  <strong>{verification.isRoleAccount ? "Yes" : "No"}</strong>
                </div>
              </div>
              {verification.mxHosts.length > 0 && (
                <p className="font-mono text-[11px] text-slate-600">
                  MX Hosts: {verification.mxHosts.slice(0, 3).join(", ")}
                </p>
              )}
              <p className="text-[11px] text-slate-500">{verification.disclaimer}</p>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-900"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          <div className="flex justify-end">
            <Button type="submit" disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  Save Verified Contact Source
                </>
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
