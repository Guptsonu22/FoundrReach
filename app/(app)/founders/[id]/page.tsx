"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Building2,
  Calendar,
  ExternalLink,
  GraduationCap,
  Mail,
  MapPin,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmailResearchPanel } from "@/features/founders/email-research-panel";
import { useFoundrReach } from "@/hooks/use-foundrreach";
import {
  getCategoryBadgeVariant,
  getCompatibilityCategory,
  normalizeWeightsClient,
} from "@/lib/scoring/categories";
import { getInitials } from "@/lib/utils";

function ScoreBar({ label, value }: { label: string; value: number }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-slate-700">{label}</span>
        <span className="font-semibold tabular-nums text-slate-900">{value}%</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-blue-600 transition-all"
          style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
        />
      </div>
    </div>
  );
}

export default function FounderDetailPage() {
  const params = useParams<{ id: string }>();
  const founderId = params?.id;
  const {
    loading,
    error,
    matches,
    founders,
    startups,
    settings,
    outreach,
    upsertOutreach,
    deleteOutreach,
    refreshAll,
  } = useFoundrReach();

  const match = useMemo(() => {
    const ranked = matches.find((m) => m.founder.id === founderId);
    if (ranked) return ranked;
    const rawFounder = founders.find((f) => f.id === founderId);
    const rawStartup = rawFounder
      ? startups.find((s) => s.id === rawFounder.startupId)
      : undefined;
    if (!rawFounder || !rawStartup) return undefined;
    return {
      founder: rawFounder,
      startup: rawStartup,
      score: {
        overall: 0,
        semantic: 0,
        skills: 0,
        industryInterest: 0,
        locationCareer: 0,
      },
      explanation: {
        whyRelevant: rawStartup.description,
        overlappingSkills: [],
        overlappingInterests: [],
        matchedCharacteristics: [],
        supportingEvidence: [],
      },
      engineUsed: "tfidf-cosine-fallback" as const,
      computedAt: rawFounder.dataLastChecked,
    };
  }, [founderId, founders, matches, startups]);
  const outreachRecord = useMemo(
    () => outreach.find((o) => o.founderId === founderId),
    [founderId, outreach]
  );

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-44 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (error) {
    return (
      <Card className="border-red-200 bg-red-50/40">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-red-900">
            <AlertCircle className="h-5 w-5" />
            Unable to load founder profile
          </CardTitle>
          <CardDescription className="text-red-800">{error}</CardDescription>
        </CardHeader>
        <CardContent className="flex items-center gap-3">
          <Button type="button" variant="outline" onClick={() => void refreshAll()}>
            <RefreshCw className="h-4 w-4" />
            Retry
          </Button>
          <Link href="/founders">
            <Button type="button" variant="ghost">
              Back to Founders
            </Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  if (!match) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
        <h1 className="text-lg font-semibold text-slate-900">Founder not found</h1>
        <p className="mt-1 text-sm text-slate-600">
          This founder ID does not exist in your active directory.
        </p>
        <Link href="/founders" className="mt-4 inline-block">
          <Button variant="outline">Back to Founders</Button>
        </Link>
      </div>
    );
  }

  const { founder, startup, score, explanation, engineUsed } = match;
  const activeWeights = normalizeWeightsClient(settings?.matchingWeights);
  const category =
    score.compatibilityCategory ?? getCompatibilityCategory(score.overall);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/founders"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Founder Directory
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant={outreachRecord ? "secondary" : "outline"}
            onClick={async () => {
              if (outreachRecord) {
                await deleteOutreach(founder.id);
              } else {
                await upsertOutreach({
                  founderId: founder.id,
                  startupId: startup.id,
                  status: "Saved",
                });
              }
            }}
          >
            {outreachRecord ? (
              <>
                <BookmarkCheck className="h-4 w-4 text-blue-700" />
                Saved ({outreachRecord.status})
              </>
            ) : (
              <>
                <Bookmark className="h-4 w-4" />
                Save Founder
              </>
            )}
          </Button>
          <Link href={`/email-studio?founderId=${founder.id}`}>
            <Button>
              <Mail className="h-4 w-4" />
              Generate Personalized Email
            </Button>
          </Link>
        </div>
      </div>

      {/* Header Card */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-start">
            <div className="flex items-start gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-lg font-bold text-white">
                {getInitials(founder.fullName)}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                    {founder.fullName}
                  </h1>
                  <Badge variant="blue">{founder.role}</Badge>
                  <Badge
                    variant={
                      founder.verificationStatus === "Verified Public Source"
                        ? "success"
                        : "blue"
                    }
                  >
                    {founder.verificationStatus ?? "Verified Public Source"}
                  </Badge>
                  <Badge variant="outline">
                    Confidence: {founder.dataConfidence}
                  </Badge>
                </div>
                <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
                  <Link
                    href={`/startups/${startup.id}`}
                    className="inline-flex items-center gap-1.5 font-medium text-slate-800 hover:text-primary hover:underline"
                  >
                    <Building2 className="h-4 w-4 text-slate-400" />
                    {startup.name} ({startup.stage})
                  </Link>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-slate-400" />
                    {startup.headquarters}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-4 w-4 text-slate-400" />
                    Checked {founder.dataLastChecked}
                  </span>
                </p>
                <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-700">
                  {founder.backgroundSummary.trim() ||
                    "Public biography unavailable in verified sources."}
                </p>
              </div>
            </div>

            <div className="shrink-0 rounded-xl border border-blue-200 bg-blue-50/70 px-5 py-4 text-center space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                Compatibility
              </p>
              <p className="text-3xl font-extrabold tabular-nums text-blue-900">
                {score.overall}%
              </p>
              <div>
                <Badge variant={getCategoryBadgeVariant(category)}>
                  {category}
                </Badge>
              </div>
              <p className="pt-0.5 text-[11px] font-mono text-blue-700">
                {engineUsed}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Compatibility Breakdown & Background */}
        <div className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-blue-600" />
                <CardTitle>AI Match Explanation & Evidence</CardTitle>
              </div>
              <CardDescription>{explanation.whyRelevant}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <ScoreBar
                  label={`Semantic Similarity (${Math.round(activeWeights.semantic * 100)}%)`}
                  value={score.semantic}
                />
                <ScoreBar
                  label={`Skill Overlap (${Math.round(activeWeights.skills * 100)}%)`}
                  value={score.skills}
                />
                <ScoreBar
                  label={`Industry & Interest (${Math.round(activeWeights.industryInterest * 100)}%)`}
                  value={score.industryInterest}
                />
                <ScoreBar
                  label={`Location & Career Fit (${Math.round(activeWeights.locationCareer * 100)}%)`}
                  value={score.locationCareer}
                />
              </div>

              <div className="space-y-2 border-t border-slate-100 pt-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Supporting Evidence
                </p>
                <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-slate-700">
                  {explanation.supportingEvidence.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="mb-1.5 text-xs font-semibold text-slate-600">
                    Matching Skills
                  </p>
                  {explanation.overlappingSkills.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {explanation.overlappingSkills.map((s) => (
                        <Badge key={s} variant="blue">
                          {s}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">
                      No direct skill overlap verified
                    </p>
                  )}
                </div>

                <div>
                  <p className="mb-1.5 text-xs font-semibold text-slate-600">
                    Shared Interests
                  </p>
                  {explanation.overlappingInterests.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {explanation.overlappingInterests.map((interest) => (
                        <Badge key={interest} variant="secondary">
                          {interest}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">
                      No direct shared interests verified
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Founder Background & Experience</CardTitle>
              <CardDescription>
                Verified public educational and career records
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <div>
                  <p className="font-medium text-slate-900">Education</p>
                  <p className="text-xs text-slate-600">
                    {founder.educationSummary || "Unavailable in public sources"}
                  </p>
                </div>
              </div>

              <div>
                <p className="font-medium text-slate-900">Prior Organizations</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {founder.priorCompanies.length > 0 ? (
                    founder.priorCompanies.map((c) => (
                      <Badge key={c} variant="secondary">
                        {c}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-xs text-slate-500">Not listed</span>
                  )}
                </div>
              </div>

              <div>
                <p className="font-medium text-slate-900">Domain Focus</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {founder.domainFocus.map((d) => (
                    <Badge key={d} variant="outline">
                      {d}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="border-t border-slate-100 pt-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Source References & Public Profile
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  {founder.publicProfileUrl ? (
                    <a
                      href={founder.publicProfileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                    >
                      {founder.profileAvailability}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : (
                    <span className="text-xs text-slate-500">
                      Individual profile URL: Unavailable (verified via company sources)
                    </span>
                  )}
                  {founder.sourceUrls.map((url) => (
                    <a
                      key={url}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-slate-600 hover:text-slate-900 hover:underline"
                    >
                      {url.replace(/^https?:\/\//, "")}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right: Startup Overview & Email Verification Research */}
        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <CardTitle>Company Overview: {startup.name}</CardTitle>
                  <CardDescription>
                    {startup.industry} / {startup.subSector}
                  </CardDescription>
                </div>
                <Link href={`/startups/${startup.id}`}>
                  <Button type="button" variant="outline" size="sm">
                    Startup Details
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 text-xs leading-relaxed text-slate-700">
              <p>{startup.description}</p>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-1.5">
                <p>
                  <strong className="text-slate-900">Stage & Funding:</strong>{" "}
                  {startup.fundingSummary}
                </p>
                <p>
                  <strong className="text-slate-900">Hiring Relevance:</strong>{" "}
                  {startup.hiringRelevance}
                </p>
                <p>
                  <strong className="text-slate-900">Company Contact:</strong>{" "}
                  {startup.publicContactEmail || "Unavailable"}
                </p>
              </div>
              <div>
                <p className="mb-1.5 font-semibold text-slate-800">Technologies</p>
                <div className="flex flex-wrap gap-1.5">
                  {startup.technologies.map((t) => (
                    <Badge key={t} variant="secondary">
                      {t}
                    </Badge>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap gap-3 pt-2">
                <a
                  href={startup.officialWebsite}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                >
                  Official Website
                  <ExternalLink className="h-3 w-3" />
                </a>
                {startup.careersUrl && (
                  <a
                    href={startup.careersUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-slate-700 hover:underline"
                  >
                    Careers Page
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {startup.sourceUrls.map((url) => (
                  <a
                    key={url}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 hover:underline"
                  >
                    {url.replace(/^https?:\/\//, "")}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ))}
              </div>
            </CardContent>
          </Card>

          <EmailResearchPanel founder={founder} startup={startup} />
        </div>
      </div>
    </div>
  );
}
