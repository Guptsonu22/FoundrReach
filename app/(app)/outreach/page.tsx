"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Building2,
  Calendar,
  FileText,
  Mail,
  RefreshCw,
  Search,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useFoundrReach } from "@/hooks/use-foundrreach";
import { cn, formatDateTimeShort } from "@/lib/utils";
import type { OutreachStatus } from "@/types";

const STATUS_META: { value: OutreachStatus; label: string }[] = [
  { value: "Saved", label: "Saved" },
  { value: "Draft", label: "Draft" },
  { value: "Ready for review", label: "Ready for Review" },
  { value: "Test sent", label: "Test Sent" },
  { value: "Follow-up planned", label: "Follow-up Planned" },
  { value: "Replied", label: "Replied (Manual)" },
  { value: "Archived", label: "Archived" },
];

function getStatusLabel(status: OutreachStatus): string {
  return STATUS_META.find((s) => s.value === status)?.label ?? status;
}

function getStatusBadgeVariant(status: OutreachStatus) {
  if (status === "Replied" || status === "Test sent") return "success";
  if (status === "Ready for review" || status === "Follow-up planned") return "blue";
  if (status === "Archived") return "secondary";
  return "outline";
}

export default function OutreachTrackerPage() {
  const {
    loading,
    error,
    outreach,
    drafts,
    outbox,
    founders,
    startups,
    refreshAll,
    upsertOutreach,
    deleteOutreach,
  } = useFoundrReach();

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [onlyFollowUps, setOnlyFollowUps] = useState(false);
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [expandedTimelines, setExpandedTimelines] = useState<Record<string, boolean>>({});
  const [deleteFounderId, setDeleteFounderId] = useState<string | null>(null);

  const founderMap = useMemo(
    () => new Map(founders.map((f) => [f.id, f])),
    [founders]
  );
  const startupMap = useMemo(
    () => new Map(startups.map((s) => [s.id, s])),
    [startups]
  );

  const draftsByFounder = useMemo(() => {
    const map = new Map<string, typeof drafts>();
    for (const d of drafts) {
      const list = map.get(d.founderId) ?? [];
      list.push(d);
      map.set(d.founderId, list);
    }
    return map;
  }, [drafts]);

  const outboxByFounder = useMemo(() => {
    const map = new Map<string, typeof outbox>();
    for (const item of outbox) {
      const list = map.get(item.founderId) ?? [];
      list.push(item);
      map.set(item.founderId, list);
    }
    return map;
  }, [outbox]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return outreach.filter((rec) => {
      const f = founderMap.get(rec.founderId);
      const s = startupMap.get(rec.startupId);
      const founderDrafts = draftsByFounder.get(rec.founderId) ?? [];
      if (statusFilter !== "all" && rec.status !== statusFilter) return false;
      if (onlyFollowUps && !rec.nextFollowUpDate) return false;
      if (q) {
        const draftSubjects = founderDrafts.map((d) => d.subject).join(" ");
        const hay =
          `${f?.fullName ?? ""} ${f?.role ?? ""} ${s?.name ?? ""} ${s?.indiaHub ?? ""} ${rec.notes} ${draftSubjects}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    draftsByFounder,
    founderMap,
    onlyFollowUps,
    outreach,
    query,
    startupMap,
    statusFilter,
  ]);

  const resetFilters = () => {
    setQuery("");
    setStatusFilter("all");
    setOnlyFollowUps(false);
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-14 w-full" />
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
            Unable to load outreach pipeline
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
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Outreach Pipeline Tracker
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage saved founders, email drafts, test-send history, notes, follow-up dates, and manual outreach statuses.
          </p>
        </div>
        <Badge variant="outline" className="gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
          Manual status tracking only — no automatic inbox or open/reply polling
        </Badge>
      </div>

      {/* Filters */}
      <div className="space-y-3 rounded-xl border border-border bg-white p-4 shadow-card">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by founder, startup, notes, or draft subject..."
              className="pl-9"
              aria-label="Search outreach pipeline"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger aria-label="Filter by outreach status">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses ({outreach.length})</SelectItem>
              {STATUS_META.map((st) => (
                <SelectItem key={st.value} value={st.value}>
                  {st.label} ({outreach.filter((o) => o.status === st.value).length})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs">
          <button
            type="button"
            aria-pressed={onlyFollowUps}
            onClick={() => setOnlyFollowUps((v) => !v)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-medium transition-colors",
              onlyFollowUps
                ? "border-blue-600 bg-blue-50 text-blue-800"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            )}
          >
            <Calendar className="h-3.5 w-3.5" />
            Scheduled follow-ups only
          </button>

          {(query || statusFilter !== "all" || onlyFollowUps) && (
            <Button type="button" variant="outline" size="sm" onClick={resetFilters}>
              Clear filters
            </Button>
          )}
        </div>
      </div>

      {outreach.length === 0 ? (
        <EmptyState
          icon={Send}
          title="No outreach records yet"
          description="Save a founder from the directory or generate a draft in Email Studio to begin tracking your pipeline."
          actions={
            <>
              <Link href="/founders">
                <Button variant="outline">Browse Founders</Button>
              </Link>
              <Link href="/email-studio">
                <Button>Open Email Studio</Button>
              </Link>
            </>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No outreach entries match these filters"
          description="Try clearing your search query or status filter to see all tracked founders."
          actions={
            <Button type="button" variant="outline" onClick={resetFilters}>
              Reset filters
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((record) => {
            const founder = founderMap.get(record.founderId);
            const startup = startupMap.get(record.startupId);
            const founderDrafts = draftsByFounder.get(record.founderId) ?? [];
            const founderOutbox = outboxByFounder.get(record.founderId) ?? [];
            const currentNotes = notesDraft[record.founderId] ?? record.notes;
            const showAllEvents = Boolean(expandedTimelines[record.id]);
            const visibleEvents = showAllEvents
              ? record.timeline
              : record.timeline.slice(0, 5);

            return (
              <Card key={record.id}>
                <CardHeader className="pb-3">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/founders/${record.founderId}`}
                          className="text-lg font-semibold text-slate-900 hover:text-primary hover:underline"
                        >
                          {founder?.fullName ?? record.founderId}
                        </Link>
                        <Badge variant={getStatusBadgeVariant(record.status)}>
                          {getStatusLabel(record.status)}
                        </Badge>
                      </div>
                      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
                        <span>{founder?.role ?? "Founder"}</span>
                        <span>at</span>
                        <Link
                          href={`/startups/${record.startupId}`}
                          className="inline-flex items-center gap-1 font-semibold text-slate-800 hover:text-primary hover:underline"
                        >
                          <Building2 className="h-3.5 w-3.5 text-slate-400" />
                          {startup?.name ?? record.startupId}
                        </Link>
                        {startup && (
                          <span className="text-slate-500">
                            ({startup.indiaHub} · {startup.stage})
                          </span>
                        )}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Select
                        value={record.status}
                        onValueChange={(val) =>
                          void upsertOutreach({
                            founderId: record.founderId,
                            startupId: record.startupId,
                            status: val as OutreachStatus,
                            notes: currentNotes,
                            nextFollowUpDate: record.nextFollowUpDate,
                          })
                        }
                      >
                        <SelectTrigger
                          className="w-48"
                          aria-label={`Update status for ${founder?.fullName ?? record.founderId}`}
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {STATUS_META.map((st) => (
                            <SelectItem key={st.value} value={st.value}>
                              {st.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>

                      <Link href={`/email-studio?founderId=${record.founderId}`}>
                        <Button variant="outline" size="sm">
                          <Mail className="h-3.5 w-3.5" />
                          Email Studio
                        </Button>
                      </Link>

                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Remove ${founder?.fullName ?? record.founderId} outreach entry`}
                        onClick={() => setDeleteFounderId(record.founderId)}
                      >
                        <Trash2 className="h-4 w-4 text-slate-500" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="grid gap-5 md:grid-cols-12">
                  {/* Left: Follow-up Date, Notes & Email History */}
                  <div className="space-y-4 md:col-span-7">
                    <div className="flex flex-wrap items-center gap-3">
                      <label
                        htmlFor={`followup-${record.id}`}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700"
                      >
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        Next follow-up date:
                      </label>
                      <Input
                        id={`followup-${record.id}`}
                        type="date"
                        className="h-9 w-44"
                        value={record.nextFollowUpDate ?? ""}
                        onChange={(e) =>
                          void upsertOutreach({
                            founderId: record.founderId,
                            startupId: record.startupId,
                            status: record.status,
                            notes: currentNotes,
                            nextFollowUpDate: e.target.value || null,
                          })
                        }
                      />
                    </div>

                    <div className="space-y-2">
                      <label
                        htmlFor={`notes-${record.id}`}
                        className="block text-xs font-medium text-slate-700"
                      >
                        Outreach Notes
                      </label>
                      <Textarea
                        id={`notes-${record.id}`}
                        rows={2}
                        value={currentNotes}
                        onChange={(e) =>
                          setNotesDraft((prev) => ({
                            ...prev,
                            [record.founderId]: e.target.value,
                          }))
                        }
                        placeholder="Add research notes, context, or follow-up reminders..."
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          void upsertOutreach({
                            founderId: record.founderId,
                            startupId: record.startupId,
                            status: record.status,
                            notes: currentNotes,
                            nextFollowUpDate: record.nextFollowUpDate,
                          })
                        }
                      >
                        Save Notes
                      </Button>
                    </div>

                    {/* Associated Email History (Drafts + Outbox Test Sends) */}
                    <div className="rounded-lg border border-slate-200 bg-white p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-600">
                          <FileText className="h-3.5 w-3.5 text-slate-400" />
                          Email History ({founderDrafts.length} drafts · {founderOutbox.length} test sends)
                        </span>
                      </div>

                      {founderDrafts.length === 0 && founderOutbox.length === 0 ? (
                        <p className="text-xs text-slate-500">
                          No email drafts or test sends recorded for this founder yet.
                        </p>
                      ) : (
                        <div className="space-y-2 text-xs">
                          {founderDrafts.map((d) => (
                            <div
                              key={d.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-100 bg-slate-50/70 px-2.5 py-2"
                            >
                              <div className="min-w-0">
                                <Link
                                  href={`/email-studio?founderId=${record.founderId}`}
                                  className="block truncate font-medium text-slate-900 hover:text-primary hover:underline"
                                >
                                  Draft: {d.subject}
                                </Link>
                                <span className="text-[11px] text-slate-500">
                                  {d.tone} · {d.wordCount} words · Updated {formatDateTimeShort(d.updatedAt)}
                                </span>
                              </div>
                              <Badge variant="outline" className="text-[10px]">
                                {d.status}
                              </Badge>
                            </div>
                          ))}

                          {founderOutbox.map((item) => (
                            <div
                              key={item.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-100 bg-slate-50/70 px-2.5 py-2"
                            >
                              <div className="min-w-0">
                                <p className="truncate font-medium text-slate-900">
                                  Test Send: {item.subject}
                                </p>
                                <span className="text-[11px] text-slate-500">
                                  To <span className="font-mono">{item.to}</span> · {formatDateTimeShort(item.sentAt)}
                                </span>
                              </div>
                              <Badge
                                variant={
                                  item.deliveryMode === "smtp" ? "success" : "warning"
                                }
                                className="text-[10px]"
                              >
                                {item.status}
                              </Badge>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right: Activity Timeline */}
                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 md:col-span-5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Activity Timeline ({record.timeline.length})
                      </CardTitle>
                      {record.timeline.length > 5 && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedTimelines((prev) => ({
                              ...prev,
                              [record.id]: !showAllEvents,
                            }))
                          }
                          className="text-[11px] font-medium text-primary hover:underline"
                        >
                          {showAllEvents
                            ? "Show recent 5"
                            : `Show all (${record.timeline.length})`}
                        </button>
                      )}
                    </div>
                    {visibleEvents.length === 0 ? (
                      <p className="text-xs text-slate-500">No activity recorded yet.</p>
                    ) : (
                      <ul className="space-y-2 text-xs">
                        {visibleEvents.map((evt) => (
                          <li key={evt.id} className="border-l-2 border-blue-300 pl-2.5">
                            <p className="font-medium text-slate-800">{evt.description}</p>
                            <p className="text-[11px] text-slate-500">
                              {formatDateTimeShort(evt.timestamp)}
                            </p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteFounderId)}
        onOpenChange={(open) => {
          if (!open) setDeleteFounderId(null);
        }}
        title="Remove founder from outreach tracker?"
        description="This removes tracking notes and timeline events for this founder."
        confirmLabel="Remove"
        onConfirm={async () => {
          if (deleteFounderId) {
            await deleteOutreach(deleteFounderId);
          }
        }}
      />
    </div>
  );
}
