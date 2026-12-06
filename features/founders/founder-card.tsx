"use client";

import Link from "next/link";
import {
  Bookmark,
  BookmarkCheck,
  Building2,
  ExternalLink,
  Mail,
  MapPin,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { getInitials } from "@/lib/utils";
import {
  getCategoryBadgeVariant,
  getCompatibilityCategory,
} from "@/lib/scoring/categories";
import type { FounderMatchResult, OutreachRecord } from "@/types";

function getVerificationBadgeVariant(status: string) {
  if (
    status === "MX Validated" ||
    status === "Provider Verified" ||
    status === "Verified Public Source"
  ) {
    return "success";
  }
  if (status === "Syntax Valid" || status === "Partially Verified") {
    return "blue";
  }
  if (status === "Risky") return "destructive";
  return "secondary";
}

export function FounderCard({
  match,
  outreachRecord,
  onToggleSave,
}: {
  match: FounderMatchResult;
  outreachRecord?: OutreachRecord;
  onToggleSave: () => Promise<void> | void;
}) {
  const { founder, startup, score, explanation } = match;
  const isSaved = Boolean(outreachRecord);

  return (
    <Card className="flex h-full flex-col justify-between transition-shadow hover:shadow-soft">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-sm font-semibold text-white">
              {getInitials(founder.fullName)}
            </div>
            <div className="min-w-0">
              <Link
                href={`/founders/${founder.id}`}
                className="block truncate text-base font-semibold text-slate-900 hover:text-primary hover:underline"
              >
                {founder.fullName}
              </Link>
              <p className="truncate text-xs text-slate-600">{founder.role}</p>
            </div>
          </div>

          <div className="flex shrink-0 flex-col items-end gap-1">
            <span className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-bold tabular-nums text-blue-800">
              {score.overall}% match
            </span>
            <Badge
              variant={getCategoryBadgeVariant(
                score.compatibilityCategory ??
                  getCompatibilityCategory(score.overall)
              )}
              className="text-[10px]"
            >
              {score.compatibilityCategory ??
                getCompatibilityCategory(score.overall)}
            </Badge>
            {outreachRecord && (
              <Badge variant="outline" className="text-[10px]">
                {outreachRecord.status}
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex-1 space-y-3 pb-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
          <Link
            href={`/startups/${startup.id}`}
            className="inline-flex items-center gap-1 font-semibold text-slate-800 hover:text-primary hover:underline"
          >
            <Building2 className="h-3.5 w-3.5 text-slate-400" />
            {startup.name}
          </Link>
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-slate-400" />
            {startup.indiaHub}
          </span>
          <Badge variant="secondary">{startup.stage}</Badge>
          <Badge
            variant={getVerificationBadgeVariant(
              founder.verificationStatus ?? "Verified Public Source"
            )}
          >
            {founder.verificationStatus ?? "Verified Public Source"}
          </Badge>
        </div>

        <p className="line-clamp-2 text-xs leading-relaxed text-slate-600">
          {explanation.whyRelevant}
        </p>

        {explanation.overlappingSkills.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {explanation.overlappingSkills.slice(0, 4).map((skill) => (
              <Badge key={skill} variant="blue">
                {skill}
              </Badge>
            ))}
          </div>
        )}

        <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 text-[11px] space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-slate-600">Email status:</span>
            <Badge variant={getVerificationBadgeVariant(founder.emailVerificationStatus)}>
              {founder.emailVerificationStatus}
            </Badge>
          </div>
          <div className="flex items-center gap-1.5 text-slate-700">
            {founder.publicEmail ? (
              <>
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                <span className="truncate font-mono">{founder.publicEmail}</span>
              </>
            ) : (
              <>
                <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                <span>Personal founder email unavailable</span>
              </>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-1.5 text-[10px] text-slate-500">
            <span>
              Source:{" "}
              {founder.sourceUrls[0] ? (
                <a
                  href={founder.sourceUrls[0]}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-slate-700 hover:text-primary hover:underline"
                >
                  {founder.sourceUrls[0].replace(/^https?:\/\//, "")}
                </a>
              ) : (
                "Official record"
              )}{" "}
              · {founder.dataLastChecked}
            </span>
            {founder.publicProfileUrl ? (
              <a
                href={founder.publicProfileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 font-medium text-primary hover:underline"
              >
                {founder.profileAvailability}
                <ExternalLink className="h-2.5 w-2.5" />
              </a>
            ) : (
              <span>Public profile unavailable</span>
            )}
          </div>
        </div>
      </CardContent>

      <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant={isSaved ? "secondary" : "outline"}
            size="sm"
            onClick={() => void onToggleSave()}
            aria-label={isSaved ? "Remove from saved" : "Save founder"}
          >
            {isSaved ? (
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
          <a
            href={startup.officialWebsite}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1 rounded-md px-2 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          >
            Site
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>

        <div className="flex items-center gap-1.5">
          <Link href={`/founders/${founder.id}`}>
            <Button type="button" variant="outline" size="sm">
              Profile
            </Button>
          </Link>
          <Link href={`/email-studio?founderId=${founder.id}`}>
            <Button type="button" size="sm">
              <Mail className="h-3.5 w-3.5" />
              Draft
            </Button>
          </Link>
        </div>
      </CardFooter>
    </Card>
  );
}
