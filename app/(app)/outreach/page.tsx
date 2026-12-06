"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  Mail,
  Search,
  Send,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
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
import { formatDateTimeShort } from "@/lib/utils";
import type { OutreachStatus } from "@/types";

const STATUS_OPTIONS: OutreachStatus[] = [
  "Saved",
  "Draft",
  "Ready for review",
  "Test sent",
  "Follow-up planned",
  "Replied",
  "Archived",
];

function getStatusBadgeVariant(status: OutreachStatus) {
  if (status === "Replied" || status === "Test sent") return "success";
  if (status === "Ready for review" || status === "Follow-up planned") return "blue";
  if (status === "Archived") return "secondary";
  return "outline";
}

export default function OutreachTrackerPage() {
  const {
    loading,
    outreach,
    founders,
    startups,
    upsertOutreach,
    deleteOutreach,
  } = useFoundrReach();

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [deleteFounderId, setDeleteFounderId] = useState<string | null>(null);

  const founderMap = useMemo(
    () => new Map(founders.map((f) => [f.id, f])),
    [founders]
  );
  const startupMap = useMemo(
    () => new Map(startups.map((s) => [s.id, s])),
    [startups]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return outreach.filter((rec) => {
      const f = founderMap.get(rec.founderId);
      const s = startupMap.get(rec.startupId);
      if (statusFilter !== "all" && rec.status !== statusFilter) return false;
      if (q) {
        const hay = `${f?.fullName ?? ""} ${s?.name ?? ""} ${rec.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [founderMap, outreach, query, startupMap, statusFilter]);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-64 w-full" />
      </div>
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
            Track saved founders, email drafts, test sends, follow-up dates, and manual reply statuses.
          </p>
        </div>
        <Badge variant="outline">
          Note: &ldquo;Replied&rdquo; status is logged manually (no real inbox polling)
        </Badge>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-xl border border-border bg-white p-4 shadow-card sm:grid-cols-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by founder, startup, or notes..."
            className="pl-9"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger>
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses ({outreach.length})</SelectItem>
            {STATUS_OPTIONS.map((st) => (
              <SelectItem key={st} value={st}>
                {st} ({outreach.filter((o) => o.status === st).length})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Send className="mx-auto h-10 w-10 text-slate-300" />
          <h2 className="mt-3 text-base font-semibold text-slate-900">
            No outreach records yet
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Save a founder from the directory or generate a draft in Email Studio to begin tracking your pipeline.
          </p>
          <div className="mt-4 flex justify-center gap-3">
            <Link href="/founders">
              <Button variant="outline">Browse Founders</Button>
            </Link>
            <Link href="/email-studio">
              <Button>Open Email Studio</Button>
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((record) => {
            const founder = founderMap.get(record.founderId);
            const startup = startupMap.get(record.startupId);
            const currentNotes = notesDraft[record.founderId] ?? record.notes;

            return (
              <Card key={record.id}>
                <CardHeader className="pb-3">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/founders/${record.founderId}`}
                          className="text-lg font-semibold text-slate-900 hover:text-primary hover:underline"
                        >
                          {founder?.fullName ?? record.founderId}
                        </Link>
                        <Badge variant={getStatusBadgeVariant(record.status)}>
                          {record.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-600">
                        {founder?.role} at <strong>{startup?.name ?? record.startupId}</strong>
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
                        <SelectTrigger className="w-44">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {STATUS_OPTIONS.map((st) => (
                            <SelectItem key={st} value={st}>
                              {st}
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
                        aria-label="Remove outreach entry"
                        onClick={() => setDeleteFounderId(record.founderId)}
                      >
                        <Trash2 className="h-4 w-4 text-slate-500" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="grid gap-5 md:grid-cols-12">
                  <div className="space-y-3 md:col-span-7">
                    <div className="flex flex-wrap items-center gap-3">
                      <label
                        htmlFor={`followup-${record.id}`}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700"
                      >
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        Next follow-up:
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
                      <Textarea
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
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 md:col-span-5">
                    <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Activity Timeline
                    </CardTitle>
                    <ul className="mt-2.5 space-y-2 text-xs">
                      {record.timeline.slice(0, 5).map((evt) => (
                        <li key={evt.id} className="border-l-2 border-blue-300 pl-2.5">
                          <p className="font-medium text-slate-800">{evt.description}</p>
                          <p className="text-[11px] text-slate-500">
                            {formatDateTimeShort(evt.timestamp)}
                          </p>
                        </li>
                      ))}
                    </ul>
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
