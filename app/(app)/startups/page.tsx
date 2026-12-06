"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Building2,
  ExternalLink,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useFoundrReach } from "@/hooks/use-foundrreach";

export default function StartupsDiscoveryPage() {
  const {
    loading,
    error,
    startups,
    founders,
    addCustomStartup,
    deleteCustomStartup,
    refreshAll,
  } = useFoundrReach();
  const [query, setQuery] = useState("");
  const [industry, setIndustry] = useState("all");
  const [hub, setHub] = useState("all");
  const [stage, setStage] = useState("all");
  const [tech, setTech] = useState("all");
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(
    null
  );

  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [newStartup, setNewStartup] = useState({
    startupName: "",
    officialWebsite: "",
    industry: "Artificial Intelligence",
    subSector: "",
    headquarters: "Bengaluru, Karnataka",
    description: "",
    stage: "Seed",
    technologiesText: "TypeScript, Python",
    hiringRelevance: "",
    sourceUrl: "",
    founderName: "",
    founderRole: "Co-Founder & CEO",
    founderBackground: "",
    founderProfileUrl: "",
  });

  const industries = useMemo(
    () => Array.from(new Set(startups.map((s) => s.industry))).sort(),
    [startups]
  );
  const hubs = useMemo(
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

  const foundersByStartup = useMemo(() => {
    const map = new Map<string, typeof founders>();
    for (const f of founders) {
      const list = map.get(f.startupId) ?? [];
      list.push(f);
      map.set(f.startupId, list);
    }
    return map;
  }, [founders]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return startups.filter((s) => {
      if (q) {
        const hay = `${s.name} ${s.description} ${s.industry} ${s.subSector} ${s.technologies.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (industry !== "all" && s.industry !== industry) return false;
      if (hub !== "all" && s.indiaHub !== hub) return false;
      if (stage !== "all" && s.stage !== stage) return false;
      if (tech !== "all" && !s.technologies.includes(tech)) return false;
      return true;
    });
  }, [hub, industry, query, stage, startups, tech]);

  const resetFilters = () => {
    setQuery("");
    setIndustry("all");
    setHub("all");
    setStage("all");
    setTech("all");
  };

  const handleAddStartup = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!newStartup.startupName.trim() || !newStartup.founderName.trim()) {
      setFormError("Startup name and founder full name are required.");
      return;
    }
    if (
      !newStartup.officialWebsite.startsWith("http") ||
      !newStartup.sourceUrl.startsWith("http")
    ) {
      setFormError("Provide valid official website and verification source URLs.");
      return;
    }
    if (newStartup.description.trim().length < 10) {
      setFormError("Verified description must be at least 10 characters.");
      return;
    }
    setSubmitting(true);
    try {
      const technologies = newStartup.technologiesText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      const ok = await addCustomStartup({
        startupName: newStartup.startupName,
        officialWebsite: newStartup.officialWebsite,
        industry: newStartup.industry,
        subSector: newStartup.subSector,
        headquarters: newStartup.headquarters,
        description: newStartup.description,
        stage: newStartup.stage,
        technologies,
        hiringRelevance: newStartup.hiringRelevance,
        sourceUrl: newStartup.sourceUrl,
        founderName: newStartup.founderName,
        founderRole: newStartup.founderRole,
        founderBackground: newStartup.founderBackground,
        founderProfileUrl: newStartup.founderProfileUrl,
      });

      if (ok) {
        setDialogOpen(false);
        setNewStartup({
          startupName: "",
          officialWebsite: "",
          industry: "Artificial Intelligence",
          subSector: "",
          headquarters: "Bengaluru, Karnataka",
          description: "",
          stage: "Seed",
          technologiesText: "TypeScript, Python",
          hiringRelevance: "",
          sourceUrl: "",
          founderName: "",
          founderRole: "Co-Founder & CEO",
          founderBackground: "",
          founderProfileUrl: "",
        });
      } else {
        setFormError("Please verify all URLs and required fields.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-14 w-full" />
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-56 w-full" />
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
            Unable to load startup directory
          </CardTitle>
          <CardDescription className="text-red-800">{error}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button type="button" variant="outline" onClick={() => void refreshAll()}>
            <RefreshCw className="h-4 w-4" />
            Retry loading startups
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Indian Startup Discovery
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {startups.length} Indian startups researched from official sites and public investor portfolios, with stored source URLs and verification confidence.
          </p>
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4" />
              Add Researched Startup
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
            <DialogHeader>
              <DialogTitle>Add Researched Indian Startup</DialogTitle>
              <DialogDescription>
                Every added startup requires a real official website and source URL to preserve data integrity.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleAddStartup} noValidate className="space-y-3.5">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="st-name">Startup Name *</Label>
                  <Input
                    id="st-name"
                    required
                    value={newStartup.startupName}
                    onChange={(e) =>
                      setNewStartup({ ...newStartup, startupName: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="st-site">Official Website *</Label>
                  <Input
                    id="st-site"
                    type="url"
                    required
                    placeholder="https://..."
                    value={newStartup.officialWebsite}
                    onChange={(e) =>
                      setNewStartup({
                        ...newStartup,
                        officialWebsite: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="st-industry">Industry *</Label>
                  <Input
                    id="st-industry"
                    required
                    value={newStartup.industry}
                    onChange={(e) =>
                      setNewStartup({ ...newStartup, industry: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="st-hq">Headquarters *</Label>
                  <Input
                    id="st-hq"
                    required
                    value={newStartup.headquarters}
                    onChange={(e) =>
                      setNewStartup({ ...newStartup, headquarters: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="st-stage">Stage *</Label>
                  <Input
                    id="st-stage"
                    required
                    value={newStartup.stage}
                    onChange={(e) =>
                      setNewStartup({ ...newStartup, stage: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="st-src">Verification Source URL *</Label>
                  <Input
                    id="st-src"
                    type="url"
                    required
                    placeholder="https://..."
                    value={newStartup.sourceUrl}
                    onChange={(e) =>
                      setNewStartup({ ...newStartup, sourceUrl: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="st-desc">Verified Description *</Label>
                <Textarea
                  id="st-desc"
                  rows={2}
                  required
                  value={newStartup.description}
                  onChange={(e) =>
                    setNewStartup({ ...newStartup, description: e.target.value })
                  }
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="st-tech">Technologies (comma-separated)</Label>
                <Input
                  id="st-tech"
                  value={newStartup.technologiesText}
                  onChange={(e) =>
                    setNewStartup({
                      ...newStartup,
                      technologiesText: e.target.value,
                    })
                  }
                />
              </div>

              <div className="grid gap-3 border-t border-slate-200 pt-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="fnd-name">Founder Full Name *</Label>
                  <Input
                    id="fnd-name"
                    required
                    value={newStartup.founderName}
                    onChange={(e) =>
                      setNewStartup({ ...newStartup, founderName: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="fnd-role">Founder Role *</Label>
                  <Input
                    id="fnd-role"
                    required
                    value={newStartup.founderRole}
                    onChange={(e) =>
                      setNewStartup({ ...newStartup, founderRole: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="fnd-bg">Founder Public Background (optional)</Label>
                  <Input
                    id="fnd-bg"
                    placeholder="Leave blank if public bio unavailable"
                    value={newStartup.founderBackground}
                    onChange={(e) =>
                      setNewStartup({
                        ...newStartup,
                        founderBackground: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="fnd-profile-url">Public Profile URL (optional)</Label>
                  <Input
                    id="fnd-profile-url"
                    type="url"
                    placeholder="https://..."
                    value={newStartup.founderProfileUrl}
                    onChange={(e) =>
                      setNewStartup({
                        ...newStartup,
                        founderProfileUrl: e.target.value,
                      })
                    }
                  />
                </div>
              </div>

              {formError && (
                <p role="alert" className="text-xs text-red-700">
                  {formError}
                </p>
              )}

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting ? "Saving..." : "Save Startup & Founder"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters */}
      <div className="space-y-3 rounded-xl border border-border bg-white p-4 shadow-card">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search startup, stack, sector..."
              className="pl-9"
              aria-label="Search startups"
            />
          </div>
          <Select value={industry} onValueChange={setIndustry}>
            <SelectTrigger aria-label="Filter startups by industry">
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
          <Select value={hub} onValueChange={setHub}>
            <SelectTrigger aria-label="Filter startups by location">
              <SelectValue placeholder="All India hubs" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All India hubs</SelectItem>
              {hubs.map((h) => (
                <SelectItem key={h} value={h}>
                  {h}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={stage} onValueChange={setStage}>
            <SelectTrigger aria-label="Filter startups by stage">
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
            <SelectTrigger aria-label="Filter startups by technology">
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

        {(query ||
          industry !== "all" ||
          hub !== "all" ||
          stage !== "all" ||
          tech !== "all") && (
          <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs text-slate-600">
            <span>
              Showing {filtered.length} of {startups.length} startups
            </span>
            <Button type="button" variant="outline" size="sm" onClick={resetFilters}>
              Clear filters
            </Button>
          </div>
        )}
      </div>

      {/* Cards */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No startups match these filters"
          description="Try clearing one or more filters or broadening your search term."
          actions={
            <Button type="button" variant="outline" onClick={resetFilters}>
              Reset all filters
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {filtered.map((startup) => {
            const team = foundersByStartup.get(startup.id) ?? [];
            return (
              <Card key={startup.id} className="flex flex-col justify-between">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/startups/${startup.id}`}
                          className="hover:text-primary hover:underline"
                        >
                          <CardTitle className="text-lg">{startup.name}</CardTitle>
                        </Link>
                        <Badge variant="blue">{startup.stage}</Badge>
                        <Badge
                          variant={
                            startup.verificationStatus === "Verified Public Source"
                              ? "success"
                              : "secondary"
                          }
                        >
                          {startup.verificationStatus ?? "Verified Public Source"}
                        </Badge>
                        <Badge variant="outline">
                          {startup.isSampleSeed ? "Starter Research Pool" : "User Added"}
                        </Badge>
                      </div>
                      <CardDescription className="mt-1 flex flex-wrap items-center gap-3 text-xs">
                        <span className="inline-flex items-center gap-1">
                          <Building2 className="h-3.5 w-3.5" />
                          {startup.industry}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" />
                          {startup.headquarters}
                        </span>
                      </CardDescription>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <Link href={`/startups/${startup.id}`}>
                        <Button type="button" variant="outline" size="sm">
                          Details
                        </Button>
                      </Link>
                      <a
                        href={startup.officialWebsite}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-9 items-center gap-1 rounded-md border border-slate-200 px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Site
                        <ExternalLink className="h-3 w-3" />
                      </a>
                      {!startup.isSampleSeed && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Delete ${startup.name}`}
                          onClick={() =>
                            setDeleteTarget({ id: startup.id, name: startup.name })
                          }
                        >
                          <Trash2 className="h-4 w-4 text-red-600" />
                        </Button>
                      )}
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="space-y-3 text-xs">
                  <p className="leading-relaxed text-slate-700">
                    {startup.description}
                  </p>
                  <p className="text-slate-600">
                    <strong className="text-slate-800">Funding / Stage:</strong>{" "}
                    {startup.fundingSummary}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {startup.technologies.map((t) => (
                      <Badge key={t} variant="secondary">
                        {t}
                      </Badge>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-[11px]">
                    <span className="inline-flex items-center gap-1.5 text-slate-700">
                      {startup.publicContactEmail ? (
                        <>
                          <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
                          <span className="font-mono">
                            {startup.publicContactEmail}
                          </span>
                        </>
                      ) : (
                        <>
                          <ShieldAlert className="h-3.5 w-3.5 text-amber-600" />
                          <span>Company contact email unavailable</span>
                        </>
                      )}
                    </span>
                    <span className="inline-flex items-center gap-2 text-slate-600">
                      <span>Sources:</span>
                      {startup.sourceUrls.slice(0, 2).map((url) => (
                        <a
                          key={url}
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-0.5 font-medium text-primary hover:underline"
                        >
                          {url.replace(/^https?:\/\//, "")}
                          <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                      ))}
                    </span>
                  </div>

                  <div className="border-t border-slate-100 pt-3">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                        <Users className="h-3.5 w-3.5 text-slate-400" />
                        Founders ({team.length})
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Checked {startup.dataLastChecked} ({startup.dataConfidence} confidence)
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {team.map((founder) => (
                        <Link
                          key={founder.id}
                          href={`/founders/${founder.id}`}
                          className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-800 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-800"
                        >
                          {founder.fullName} ({founder.role})
                        </Link>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={
          deleteTarget
            ? `Delete custom startup "${deleteTarget.name}"?`
            : "Delete startup?"
        }
        description="This permanently removes this user-added startup and its associated founder record."
        confirmLabel="Delete"
        destructive={true}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteCustomStartup(deleteTarget.id);
          }
        }}
      />
    </div>
  );
}
