"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  Bookmark,
  BookmarkCheck,
  Mail,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useFoundrReach } from "@/hooks/use-foundrreach";

export default function RecommendationsPage() {
  const {
    loading,
    matchingLoading,
    matches,
    matchEngineUsed,
    settings,
    runMatching,
    outreach,
    upsertOutreach,
    deleteOutreach,
  } = useFoundrReach();

  const outreachMap = useMemo(
    () => new Map(outreach.map((o) => [o.founderId, o])),
    [outreach]
  );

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
            Weighted scoring: {Math.round(settings.matchingWeights.semantic * 100)}% semantic,{" "}
            {Math.round(settings.matchingWeights.skills * 100)}% skills,{" "}
            {Math.round(settings.matchingWeights.industryInterest * 100)}% industry/interest,{" "}
            {Math.round(settings.matchingWeights.locationCareer * 100)}% location/career fit.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link href="/settings">
            <Button variant="outline" size="sm">
              <SlidersHorizontal className="h-4 w-4" />
              Adjust Weights
            </Button>
          </Link>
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

      <div className="space-y-4">
        {matches.map((item, idx) => {
          const savedRecord = outreachMap.get(item.founder.id);
          return (
            <Card key={item.founder.id} className="overflow-hidden">
              <CardHeader className="pb-3">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold tabular-nums text-white">
                      #{idx + 1}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/founders/${item.founder.id}`}
                          className="text-lg font-semibold text-slate-900 hover:text-primary hover:underline"
                        >
                          {item.founder.fullName}
                        </Link>
                        <Badge variant="secondary">{item.founder.role}</Badge>
                        <span className="text-sm font-medium text-slate-700">
                          at {item.startup.name}
                        </span>
                      </div>
                      <CardDescription className="mt-1">
                        {item.startup.industry} | {item.startup.indiaHub} | {item.startup.stage}
                      </CardDescription>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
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

              <CardContent className="space-y-3">
                <p className="text-sm leading-relaxed text-slate-700">
                  {item.explanation.whyRelevant}
                </p>

                <div className="grid grid-cols-2 gap-2 rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs sm:grid-cols-4">
                  <div>
                    <span className="text-slate-500">Semantic</span>
                    <p className="font-semibold tabular-nums text-slate-900">
                      {item.score.semantic}%
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Skills</span>
                    <p className="font-semibold tabular-nums text-slate-900">
                      {item.score.skills}%
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Industry / Interest</span>
                    <p className="font-semibold tabular-nums text-slate-900">
                      {item.score.industryInterest}%
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Location / Career</span>
                    <p className="font-semibold tabular-nums text-slate-900">
                      {item.score.locationCareer}%
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap gap-1.5">
                    {item.explanation.overlappingSkills.map((skill) => (
                      <Badge key={skill} variant="blue">
                        {skill}
                      </Badge>
                    ))}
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
    </div>
  );
}
