"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Bookmark,
  BookmarkCheck,
  Building2,
  Mail,
  MapPin,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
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
import { useFoundrReach } from "@/hooks/use-foundrreach";
import {
  DEFAULT_WEIGHTS,
  getCategoryBadgeVariant,
  getCompatibilityCategory,
  normalizeWeightsClient,
} from "@/lib/scoring/categories";

export default function RecommendationsPage() {
  const {
    loading,
    error,
    matchingLoading,
    matches,
    matchEngineUsed,
    settings,
    runMatching,
    updateSettings,
    refreshAll,
    outreach,
    upsertOutreach,
    deleteOutreach,
  } = useFoundrReach();

  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [showWeightEditor, setShowWeightEditor] = useState(false);
  const [draftWeights, setDraftWeights] = useState(settings.matchingWeights);
  const [savingWeights, setSavingWeights] = useState(false);

  const outreachMap = useMemo(
    () => new Map(outreach.map((o) => [o.founderId, o])),
    [outreach]
  );

  const activeWeights = useMemo(
    () => normalizeWeightsClient(settings.matchingWeights),
    [settings.matchingWeights]
  );

  const filteredMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return matches.filter((item) => {
      const category =
        item.score.compatibilityCategory ??
        getCompatibilityCategory(item.score.overall);
      if (categoryFilter !== "all" && category !== categoryFilter) {
        return false;
      }
      if (q) {
        const hay =
          `${item.founder.fullName} ${item.startup.name} ${item.startup.industry} ${item.startup.subSector} ${item.explanation.overlappingSkills.join(" ")} ${item.explanation.overlappingInterests.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [categoryFilter, matches, query]);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-36 w-full" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <Card className="border-red-200 bg-red-50/40">
        <CardHeader>
          <div className="flex items-center gap-2 text-red-900">
            <AlertCircle className="h-5 w-5" />
            <h2 className="text-lg font-semibold">Unable to load ranked matches</h2>
          </div>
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

  const draftSum =
    draftWeights.semantic +
    draftWeights.skills +
    draftWeights.industryInterest +
    draftWeights.locationCareer;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="blue">AI Ranking Engine</Badge>
            {matchEngineUsed && (
              <Badge variant="outline" className="font-mono text-[11px]">
                Engine: {matchEngineUsed}
              </Badge>
            )}
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Ranked Founder Recommendations
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Active normalized weights: {Math.round(activeWeights.semantic * 100)}% semantic,{" "}
            {Math.round(activeWeights.skills * 100)}% skills,{" "}
            {Math.round(activeWeights.industryInterest * 100)}% industry/interest,{" "}
            {Math.round(activeWeights.locationCareer * 100)}% location/career fit.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setDraftWeights(settings.matchingWeights);
              setShowWeightEditor((v) => !v);
            }}
          >
            <SlidersHorizontal className="h-4 w-4" />
            {showWeightEditor ? "Hide Weights" : "Configure Weights"}
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={matchingLoading}
            onClick={() => void runMatching()}
          >
            <RefreshCw
              className={`h-4 w-4 ${matchingLoading ? "animate-spin" : ""}`}
            />
            Re-rank Matches
          </Button>
        </div>
      </div>

      {showWeightEditor && (
        <Card className="border-blue-200 bg-blue-50/30">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Configure Scoring Weights
                </h2>
                <CardDescription>
                  Adjust factor weights and apply immediately. Weights normalize automatically (current sum: {draftSum.toFixed(2)}).
                </CardDescription>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setDraftWeights({ ...DEFAULT_WEIGHTS })}
              >
                Reset 50 / 25 / 15 / 10
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-1">
                <Label htmlFor="rec-w-sem">Semantic Similarity</Label>
                <Input
                  id="rec-w-sem"
                  type="number"
                  step="0.05"
                  min={0}
                  max={1}
                  value={draftWeights.semantic}
                  onChange={(e) =>
                    setDraftWeights({
                      ...draftWeights,
                      semantic: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="rec-w-skills">Technical Skills</Label>
                <Input
                  id="rec-w-skills"
                  type="number"
                  step="0.05"
                  min={0}
                  max={1}
                  value={draftWeights.skills}
                  onChange={(e) =>
                    setDraftWeights({
                      ...draftWeights,
                      skills: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="rec-w-ind">Industry & Interests</Label>
                <Input
                  id="rec-w-ind"
                  type="number"
                  step="0.05"
                  min={0}
                  max={1}
                  value={draftWeights.industryInterest}
                  onChange={(e) =>
                    setDraftWeights({
                      ...draftWeights,
                      industryInterest: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="rec-w-loc">Location & Career</Label>
                <Input
                  id="rec-w-loc"
                  type="number"
                  step="0.05"
                  min={0}
                  max={1}
                  value={draftWeights.locationCareer}
                  onChange={(e) =>
                    setDraftWeights({
                      ...draftWeights,
                      locationCareer: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowWeightEditor(false)}
              >
                Close
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={savingWeights || draftSum <= 0}
                onClick={async () => {
                  setSavingWeights(true);
                  try {
                    const ok = await updateSettings({
                      ...settings,
                      matchingWeights: draftWeights,
                    });
                    if (ok) setShowWeightEditor(false);
                  } finally {
                    setSavingWeights(false);
                  }
                }}
              >
                {savingWeights ? "Applying..." : "Save Weights & Re-rank"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Search & Compatibility Category Filter */}
      <div className="grid gap-3 rounded-xl border border-border bg-white p-4 shadow-card sm:grid-cols-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter ranked founders, startups, skills, or interests..."
            className="pl-9"
            aria-label="Search recommendations"
          />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger aria-label="Filter by compatibility category">
            <SelectValue placeholder="All compatibility levels" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All compatibility levels</SelectItem>
            <SelectItem value="Strong Match">Strong Match (75%+)</SelectItem>
            <SelectItem value="Good Fit">Good Fit (50–74%)</SelectItem>
            <SelectItem value="Moderate Fit">Moderate Fit (25–49%)</SelectItem>
            <SelectItem value="Low Compatibility">Low Compatibility (&lt;25%)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {filteredMatches.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No matching founders found"
          description="Try clearing your recommendation filters or completing more profile skills and interests."
          actions={
            (query || categoryFilter !== "all") ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setQuery("");
                  setCategoryFilter("all");
                }}
              >
                Clear filters
              </Button>
            ) : (
              <Link href="/profile">
                <Button type="button" variant="outline">
                  Update Your Profile
                </Button>
              </Link>
            )
          }
        />
      ) : (
        <div className="space-y-4">
          {filteredMatches.map((item, idx) => {
            const savedRecord = outreachMap.get(item.founder.id);
            const category =
              item.score.compatibilityCategory ??
              getCompatibilityCategory(item.score.overall);

            return (
              <Card key={item.founder.id} className="overflow-hidden">
                <CardHeader className="pb-3">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="flex items-start gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold tabular-nums text-white">
                        #{idx + 1}
                      </div>
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/founders/${item.founder.id}`}
                            className="text-lg font-semibold text-slate-900 hover:text-primary hover:underline"
                          >
                            {item.founder.fullName}
                          </Link>
                          <Badge variant="secondary">{item.founder.role}</Badge>
                          <Badge variant={getCategoryBadgeVariant(category)}>
                            {category}
                          </Badge>
                        </div>
                        <CardDescription className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                          <Link
                            href={`/startups/${item.startup.id}`}
                            className="inline-flex items-center gap-1 font-semibold text-slate-800 hover:text-primary hover:underline"
                          >
                            <Building2 className="h-3.5 w-3.5 text-slate-400" />
                            {item.startup.name}
                          </Link>
                          <span>
                            {item.startup.industry}
                            {item.startup.subSector ? ` · ${item.startup.subSector}` : ""}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3 text-slate-400" />
                            {item.startup.indiaHub}
                          </span>
                          <span>{item.startup.stage}</span>
                        </CardDescription>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <div className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-right">
                        <span className="block text-[10px] font-semibold uppercase text-blue-700">
                          Match Score
                        </span>
                        <span className="text-lg font-extrabold tabular-nums text-blue-900">
                          {item.score.overall}%
                        </span>
                      </div>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="space-y-5">
                  {/* Relevant Startup Context */}
                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs leading-relaxed text-slate-700 space-y-1">
                    <p className="text-slate-700">
                      <span className="font-semibold text-slate-900">
                        Startup Context:
                      </span>{" "}
                      {item.startup.description}
                    </p>
                    <p className="text-slate-600">
                      <span className="font-semibold text-slate-900">
                        Hiring Focus:
                      </span>{" "}
                      {item.startup.hiringRelevance}
                    </p>
                  </div>

                  {/* Explanation for the Score */}
                  <div className="space-y-2">
                    <p className="text-sm font-medium leading-relaxed text-slate-800">
                      {item.explanation.whyRelevant}
                    </p>
                    {item.explanation.supportingEvidence.length > 0 && (
                      <ul className="list-disc space-y-1 pl-4 text-xs text-slate-600">
                        {item.explanation.supportingEvidence.map((ev, i) => (
                          <li key={i}>{ev}</li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Weighted Factor Breakdown */}
                  <div className="grid grid-cols-2 gap-2 rounded-lg border border-slate-200 bg-white p-3 text-xs sm:grid-cols-4">
                    <div>
                      <span className="text-slate-500">
                        Semantic ({Math.round(activeWeights.semantic * 100)}%)
                      </span>
                      <p className="font-semibold tabular-nums text-slate-900">
                        {item.score.semantic}%
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">
                        Skills ({Math.round(activeWeights.skills * 100)}%)
                      </span>
                      <p className="font-semibold tabular-nums text-slate-900">
                        {item.score.skills}%
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">
                        Industry / Interest ({Math.round(activeWeights.industryInterest * 100)}%)
                      </span>
                      <p className="font-semibold tabular-nums text-slate-900">
                        {item.score.industryInterest}%
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">
                        Location / Career ({Math.round(activeWeights.locationCareer * 100)}%)
                      </span>
                      <p className="font-semibold tabular-nums text-slate-900">
                        {item.score.locationCareer}%
                      </p>
                    </div>
                  </div>

                  {/* Matching Skills & Shared Interests */}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Matching Skills
                      </span>
                      {item.explanation.overlappingSkills.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {item.explanation.overlappingSkills.map((skill) => (
                            <Badge key={skill} variant="blue">
                              {skill}
                            </Badge>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500">
                          No direct skill overlap verified yet
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Shared Interests
                      </span>
                      {item.explanation.overlappingInterests.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {item.explanation.overlappingInterests.map((interest) => (
                            <Badge key={interest} variant="secondary">
                              {interest}
                            </Badge>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500">
                          No direct shared interests verified yet
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                    <div className="flex flex-wrap gap-1.5">
                      {item.explanation.matchedCharacteristics.map((c) => (
                        <Badge key={c} variant="success">
                          {c}
                        </Badge>
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant={savedRecord ? "secondary" : "outline"}
                        size="sm"
                        onClick={async () => {
                          if (savedRecord) {
                            await deleteOutreach(item.founder.id);
                          } else {
                            await upsertOutreach({
                              founderId: item.founder.id,
                              startupId: item.startup.id,
                              status: "Saved",
                            });
                          }
                        }}
                      >
                        {savedRecord ? (
                          <>
                            <BookmarkCheck className="h-3.5 w-3.5 text-blue-700" />
                            Saved
                          </>
                        ) : (
                          <>
                            <Bookmark className="h-3.5 w-3.5" />
                            Save
                          </>
                        )}
                      </Button>
                      <Link href={`/founders/${item.founder.id}`}>
                        <Button variant="outline" size="sm">
                          <Sparkles className="h-3.5 w-3.5" />
                          Evidence
                        </Button>
                      </Link>
                      <Link href={`/email-studio?founderId=${item.founder.id}`}>
                        <Button size="sm">
                          <Mail className="h-3.5 w-3.5" />
                          Draft Email
                        </Button>
                      </Link>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
