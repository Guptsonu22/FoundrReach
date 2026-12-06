"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  Building2,
  Database,
  FileEdit,
  FileUp,
  Mail,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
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
import { useFoundrReach } from "@/hooks/use-foundrreach";
import { computeProfileCompletion } from "@/lib/validation/profile-completion";
import { formatDateTimeShort } from "@/lib/utils";
import { cn } from "@/lib/utils";
import type { OutreachStatus } from "@/types";

const PIPELINE_STATUSES: { status: OutreachStatus; label: string }[] = [
  { status: "Saved", label: "Saved" },
  { status: "Draft", label: "Draft" },
  { status: "Ready for review", label: "Ready for Review" },
  { status: "Test sent", label: "Test Sent" },
  { status: "Follow-up planned", label: "Follow-up Planned" },
  { status: "Replied", label: "Replied (Manual)" },
  { status: "Archived", label: "Archived" },
];

export default function DashboardPage() {
  const {
    loading,
    error,
    mode,
    startups,
    founders,
    matches,
    matchEngineUsed,
    drafts,
    outbox,
    outreach,
    profile,
    refreshAll,
  } = useFoundrReach();

  const founderMap = useMemo(
    () => new Map(founders.map((f) => [f.id, f])),
    [founders]
  );

  const recommendedCount = useMemo(
    () => matches.filter((m) => m.score.overall >= 50).length,
    [matches]
  );
  const savedFoundersCount = useMemo(
    () => outreach.filter((o) => o.status !== "Archived").length,
    [outreach]
  );
  const manualRepliesCount = useMemo(
    () => outreach.filter((o) => o.status === "Replied").length,
    [outreach]
  );

  const matchDistribution = useMemo(() => {
    const buckets = [
      { range: "75-100%", count: 0 },
      { range: "50-74%", count: 0 },
      { range: "25-49%", count: 0 },
      { range: "0-24%", count: 0 },
    ];
    for (const m of matches) {
      if (m.score.overall >= 75) buckets[0].count += 1;
      else if (m.score.overall >= 50) buckets[1].count += 1;
      else if (m.score.overall >= 25) buckets[2].count += 1;
      else buckets[3].count += 1;
    }
    return buckets;
  }, [matches]);

  const sectorBreakdown = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of startups) {
      counts.set(s.industry, (counts.get(s.industry) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([industry, count]) => ({
        industry: industry.replace("Artificial Intelligence", "AI").replace(" & ", "/"),
        count,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [startups]);

  const recentEvents = useMemo(() => {
    return outreach
      .flatMap((rec) =>
        rec.timeline.map((evt) => ({
          ...evt,
          founderId: rec.founderId,
          founderName: founderMap.get(rec.founderId)?.fullName ?? rec.founderId,
        }))
      )
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
      .slice(0, 8);
  }, [founderMap, outreach]);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-72 w-full" />
          <Skeleton className="h-72 w-full" />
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
            Unable to load workspace analytics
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

  const statCards = [
    {
      label: "Total Startups",
      value: startups.length,
      icon: Building2,
      sub: "Researched records in active DB",
    },
    {
      label: "Total Founders",
      value: founders.length,
      icon: Users,
      sub: "Verified founder profiles",
    },
    {
      label: "Recommended Founders",
      value: recommendedCount,
      icon: Sparkles,
      sub: "50%+ overall compatibility score",
    },
    {
      label: "Saved Founders",
      value: savedFoundersCount,
      icon: Bookmark,
      sub: `${manualRepliesCount} manually marked Replied`,
    },
    {
      label: "Draft Emails",
      value: drafts.length,
      icon: FileEdit,
      sub: `${drafts.filter((d) => d.status === "Ready for review").length} ready for review`,
    },
    {
      label: "Test Sends",
      value: outbox.length,
      icon: Send,
      sub: `${outbox.filter((o) => o.deliveryMode === "smtp").length} SMTP · ${outbox.filter((o) => o.deliveryMode === "simulated").length} simulated`,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Outreach Workspace Dashboard
            </h1>
            <Badge variant={mode === "supabase" ? "success" : "warning"}>
              {mode === "supabase" ? "Live Supabase Analytics" : "Demo Mode Analytics"}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Active profile: <strong>{profile.fullName}</strong> (
            {computeProfileCompletion(profile).percentage}% complete) | Matching
            engine:{" "}
            <code className="font-mono text-xs">{matchEngineUsed || "pending"}</code>
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link href="/onboarding">
            <Button variant="outline" size="sm">
              <FileUp className="h-4 w-4" />
              Upload Resume
            </Button>
          </Link>
          <Link href="/recommendations">
            <Button size="sm">
              <Sparkles className="h-4 w-4" />
              View Ranked Matches
            </Button>
          </Link>
        </div>
      </div>

      <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
        <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-700" />
        <span>
          All dashboard counters reflect live active-provider records only. FoundrReach does not track email delivery, opens, or replies automatically — reply status updates are strictly manual.
        </span>
      </div>

      {/* 6 Core Dashboard KPI Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Card key={card.label} className="overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {card.label}
                </CardTitle>
                <div className="h-8 w-8 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600">
                  <Icon className="h-4 w-4" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-1">
                  <p className="text-3xl font-bold tabular-nums text-slate-900">
                    {card.value}
                  </p>
                  <p className="text-xs text-slate-600">{card.sub}</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Pipeline Status Strip */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-base">Pipeline Stage Distribution</CardTitle>
            <Link href="/outreach" className="text-xs font-medium text-primary hover:underline">
              Open Outreach Tracker →
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
            {PIPELINE_STATUSES.map(({ status, label }) => {
              const count = outreach.filter((o) => o.status === status).length;
              const isActive = status === "Saved" || status === "Draft" || status === "Ready for review";
              return (
                <div
                  key={status}
                  className={cn(
                    "rounded-lg border p-2.5 text-center transition-colors",
                    isActive
                      ? "border-blue-200 bg-blue-50/60"
                      : "border-slate-200 bg-slate-50/70"
                  )}
                >
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    {label}
                  </span>
                  <span className="mt-0.5 block text-xl font-bold tabular-nums text-slate-900">
                    {count}
                  </span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Match Distribution</CardTitle>
            <CardDescription>
              Real-time score distribution across {matches.length} Indian startup founders
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={matchDistribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="range" tick={{ fontSize: 12, fill: "#475569" }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#475569" }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Founders" fill="#2563EB" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-4 gap-2 text-center text-xs">
              {matchDistribution.map((b) => (
                <div key={b.range} className="rounded border border-slate-100 bg-slate-50 py-1.5">
                  <span className="text-slate-500">{b.range}: </span>
                  <strong className="tabular-nums text-slate-900">{b.count}</strong>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Startup Sector Coverage</CardTitle>
            <CardDescription>
              Distribution of researched startups across Indian tech verticals
            </CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sectorBreakdown} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: "#475569" }} />
                <YAxis
                  dataKey="industry"
                  type="category"
                  width={110}
                  tick={{ fontSize: 11, fill: "#334155" }}
                />
                <Tooltip />
                <Bar dataKey="count" name="Startups" fill="#0F172A" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Top Recommendations + Recent Activity + Quick Actions */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Top Recommended Founders</CardTitle>
              <CardDescription>Highest overlap with your current profile</CardDescription>
            </div>
            <Link href="/recommendations">
              <Button variant="ghost" size="sm">
                See all
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {matches.slice(0, 4).map((m) => (
              <div
                key={m.founder.id}
                className="flex flex-col justify-between gap-3 rounded-lg border border-slate-200 p-3.5 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <Link
                    href={`/founders/${m.founder.id}`}
                    className="font-semibold text-slate-900 hover:text-primary hover:underline"
                  >
                    {m.founder.fullName}
                  </Link>
                  <p className="text-xs text-slate-600">
                    {m.founder.role} at {m.startup.name} ({m.startup.indiaHub})
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Badge variant="blue">{m.score.overall}% match</Badge>
                  <Link href={`/email-studio?founderId=${m.founder.id}`}>
                    <Button size="sm" variant="outline">
                      <Mail className="h-3.5 w-3.5" />
                      Draft
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
            </CardHeader>
            <CardContent>
              {recentEvents.length === 0 ? (
                <p className="rounded-lg border border-dashed border-slate-200 p-4 text-xs text-slate-500">
                  No outreach activity logged yet. Save a founder or test-send a draft to populate this timeline.
                </p>
              ) : (
                <ul className="space-y-2.5 text-xs">
                  {recentEvents.map((evt) => (
                    <li
                      key={evt.id}
                      className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2 last:border-0"
                    >
                      <div className="min-w-0">
                        <Link
                          href={`/founders/${evt.founderId}`}
                          className="font-semibold text-slate-900 hover:text-primary hover:underline"
                        >
                          {evt.founderName}
                        </Link>
                        <p className="text-slate-700">{evt.description}</p>
                      </div>
                      <span className="shrink-0 text-[11px] text-slate-500">
                        {formatDateTimeShort(evt.timestamp)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-2.5">
              <Link href="/founders">
                <Button variant="outline" className="w-full justify-start" size="sm">
                  <Users className="h-4 w-4" />
                  Founders
                </Button>
              </Link>
              <Link href="/email-studio">
                <Button variant="outline" className="w-full justify-start" size="sm">
                  <Mail className="h-4 w-4" />
                  Email Studio
                </Button>
              </Link>
              <Link href="/outreach">
                <Button variant="outline" className="w-full justify-start" size="sm">
                  <Send className="h-4 w-4" />
                  Tracker
                </Button>
              </Link>
              <Link href="/data-sourcing">
                <Button variant="outline" className="w-full justify-start" size="sm">
                  <Database className="h-4 w-4" />
                  Data & Costs
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
