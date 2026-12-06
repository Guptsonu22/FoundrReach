"use client";

import React, { useMemo, useState } from "react";
import { AlertCircle, Bookmark, Mail, RefreshCw, Search, Users } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { useFoundrReach } from "@/hooks/use-foundrreach";
import { FounderCard } from "@/features/founders/founder-card";
import { cn } from "@/lib/utils";
import type { FounderMatchResult } from "@/types";

export default function FoundersDirectoryPage() {
  const {
    loading,
    error,
    matches,
    founders,
    outreach,
    upsertOutreach,
    deleteOutreach,
    refreshAll,
    startups,
  } = useFoundrReach();

  const [query, setQuery] = useState("");
  const [industry, setIndustry] = useState("all");
  const [location, setLocation] = useState("all");
  const [stage, setStage] = useState("all");
  const [tech, setTech] = useState("all");
  const [onlySaved, setOnlySaved] = useState(false);
  const [onlyEmailAvailable, setOnlyEmailAvailable] = useState(false);

  const industries = useMemo(
    () => Array.from(new Set(startups.map((s) => s.industry))).sort(),
    [startups]
  );
  const locations = useMemo(
    () => Array.from(new Set(startups.map((s) => s.indiaHub))).sort(),
    [startups]
  );
  const stages = useMemo(
    () => Array.from(new Set(startups.map((s) => s.stage))).sort(),
    [startups]
  );
  const technologies = useMemo(
    () => Array.from(new Set(startups.flatMap((s) => s.technologies))).sort(),
    [startups]
  );

  const outreachMap = useMemo(
    () => new Map(outreach.map((o) => [o.founderId, o])),
    [outreach]
  );

  const directoryEntries = useMemo<FounderMatchResult[]>(() => {
    if (matches.length > 0) return matches;
    const startupMap = new Map(startups.map((s) => [s.id, s]));
    return founders
      .map((founder): FounderMatchResult | null => {
        const startup = startupMap.get(founder.startupId);
        if (!startup) return null;
        return {
          founder,
          startup,
          score: {
            overall: 0,
            semantic: 0,
            skills: 0,
            industryInterest: 0,
            locationCareer: 0,
          },
          explanation: {
            whyRelevant: startup.description,
            overlappingSkills: [],
            overlappingInterests: [],
            matchedCharacteristics: [],
            supportingEvidence: [],
          },
          engineUsed: "tfidf-cosine-fallback",
          computedAt: founder.dataLastChecked,
        };
      })
      .filter((item): item is FounderMatchResult => Boolean(item));
  }, [founders, matches, startups]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return directoryEntries.filter(({ founder, startup }) => {
      if (q) {
        const hay =
          `${founder.fullName} ${founder.role} ${founder.backgroundSummary} ${startup.name} ${startup.industry} ${startup.technologies.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (industry !== "all" && startup.industry !== industry) return false;
      if (location !== "all" && startup.indiaHub !== location) return false;
      if (stage !== "all" && startup.stage !== stage) return false;
      if (tech !== "all" && !startup.technologies.includes(tech)) return false;
      if (onlySaved && !outreachMap.has(founder.id)) return false;
      if (onlyEmailAvailable && !founder.publicEmail) return false;
      return true;
    });
  }, [
    directoryEntries,
    industry,
    location,
    onlyEmailAvailable,
    onlySaved,
    outreachMap,
    query,
    stage,
    tech,
  ]);

  const resetFilters = () => {
    setQuery("");
    setIndustry("all");
    setLocation("all");
    setStage("all");
    setTech("all");
    setOnlySaved(false);
    setOnlyEmailAvailable(false);
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-12 w-full" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Skeleton key={idx} className="h-64 w-full" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Card className="border-red-200 bg-red-50/40">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-red-900">
            <AlertCircle className="h-5 w-5" />
            Unable to load founder directory
          </CardTitle>
          <CardDescription className="text-red-800">{error}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button type="button" variant="outline" onClick={() => void refreshAll()}>
            <RefreshCw className="h-4 w-4" />
            Retry loading founders
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Indian Startup Founder Directory
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Search and filter {directoryEntries.length} verified founders across{" "}
            {startups.length} researched Indian startups, ranked by your profile match.
          </p>
        </div>
        {(query ||
          industry !== "all" ||
          location !== "all" ||
          stage !== "all" ||
          tech !== "all" ||
          onlySaved ||
          onlyEmailAvailable) && (
          <Button type="button" variant="outline" size="sm" onClick={resetFilters}>
            Clear filters
          </Button>
        )}
      </div>

      {/* Filter Bar */}
      <div className="space-y-3 rounded-xl border border-border bg-white p-4 shadow-card">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-1">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search founder or startup..."
              className="pl-9"
              aria-label="Search founders or startups"
            />
          </div>

          <Select value={industry} onValueChange={setIndustry}>
            <SelectTrigger aria-label="Filter by industry">
              <SelectValue placeholder="All industries" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All industries</SelectItem>
              {industries.map((ind) => (
                <SelectItem key={ind} value={ind}>
                  {ind}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={location} onValueChange={setLocation}>
            <SelectTrigger aria-label="Filter by location">
              <SelectValue placeholder="All India hubs" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All India hubs</SelectItem>
              {locations.map((loc) => (
                <SelectItem key={loc} value={loc}>
                  {loc}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={stage} onValueChange={setStage}>
            <SelectTrigger aria-label="Filter by stage">
              <SelectValue placeholder="All stages" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All stages</SelectItem>
              {stages.map((st) => (
                <SelectItem key={st} value={st}>
                  {st}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={tech} onValueChange={setTech}>
            <SelectTrigger aria-label="Filter by technology">
              <SelectValue placeholder="All technologies" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All technologies</SelectItem>
              {technologies.map((t) => (
                <SelectItem key={t} value={t}>
                  {t}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={onlySaved}
              onClick={() => setOnlySaved((v) => !v)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-medium transition-colors",
                onlySaved
                  ? "border-blue-600 bg-blue-50 text-blue-800"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              )}
            >
              <Bookmark className="h-3.5 w-3.5" />
              Saved only
            </button>
            <button
              type="button"
              aria-pressed={onlyEmailAvailable}
              onClick={() => setOnlyEmailAvailable((v) => !v)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-medium transition-colors",
                onlyEmailAvailable
                  ? "border-blue-600 bg-blue-50 text-blue-800"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              )}
            >
              <Mail className="h-3.5 w-3.5" />
              Public / researched email available
            </button>
          </div>
          <span className="text-slate-500">
            Showing {filtered.length} of {directoryEntries.length} founders
          </span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No founders match these filters"
          description="Try clearing one or more filters or broadening your search query."
          actions={
            <Button type="button" variant="outline" onClick={resetFilters}>
              Reset all filters
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((match) => {
            const record = outreachMap.get(match.founder.id);
            return (
              <FounderCard
                key={match.founder.id}
                match={match}
                outreachRecord={record}
                onToggleSave={async () => {
                  if (record) {
                    await deleteOutreach(match.founder.id);
                  } else {
                    await upsertOutreach({
                      founderId: match.founder.id,
                      startupId: match.startup.id,
                      status: "Saved",
                    });
                  }
                }}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
