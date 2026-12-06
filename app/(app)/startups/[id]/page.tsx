"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Building2,
  Calendar,
  ExternalLink,
  Mail,
  MapPin,
  Pencil,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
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
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useFoundrReach } from "@/hooks/use-foundrreach";

function getVerificationBadgeVariant(status?: string) {
  if (status === "Verified Public Source" || status === "MX Validated" || status === "Provider Verified") {
    return "success";
  }
  if (status === "Partially Verified" || status === "Syntax Valid") {
    return "blue";
  }
  if (status === "Risky") {
    return "destructive";
  }
  return "secondary";
}

export default function StartupDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const startupId = params?.id;

  const {
    loading,
    error,
    startups,
    founders,
    outreach,
    upsertOutreach,
    deleteOutreach,
    deleteCustomStartup,
    updateCustomStartup,
    refreshAll,
  } = useFoundrReach();

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({
    startupName: "",
    officialWebsite: "",
    industry: "",
    headquarters: "",
    stage: "",
    description: "",
    technologiesText: "",
    sourceUrl: "",
    founderName: "",
    founderRole: "",
    founderBackground: "",
    founderProfileUrl: "",
  });

  const startup = useMemo(
    () => startups.find((s) => s.id === startupId),
    [startupId, startups]
  );

  const teamFounders = useMemo(
    () => founders.filter((f) => f.startupId === startupId),
    [founders, startupId]
  );

  const outreachMap = useMemo(
    () => new Map(outreach.map((o) => [o.founderId, o])),
    [outreach]
  );

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-44" />
        <Skeleton className="h-52 w-full" />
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
            Unable to load startup details
          </CardTitle>
          <CardDescription className="text-red-800">{error}</CardDescription>
        </CardHeader>
        <CardContent className="flex items-center gap-3">
          <Button type="button" variant="outline" onClick={() => void refreshAll()}>
            <RefreshCw className="h-4 w-4" />
            Retry
          </Button>
          <Link href="/startups">
            <Button type="button" variant="ghost">
              Back to Startup Directory
            </Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  if (!startup) {
    return (
      <EmptyState
        icon={Building2}
        title="Startup not found"
        description="This startup ID does not exist in your active researched directory."
        actions={
          <Link href="/startups">
            <Button variant="outline">Back to Startup Directory</Button>
          </Link>
        }
      />
    );
  }

  const handleDeleteCustom = async () => {
    setDeleting(true);
    try {
      const ok = await deleteCustomStartup(startup.id);
      if (ok) {
        setConfirmDeleteOpen(false);
        router.push("/startups");
      }
    } finally {
      setDeleting(false);
    }
  };

  const openEditDialog = () => {
    const leadFounder = teamFounders[0];
    setEditError(null);
    setEditForm({
      startupName: startup.name,
      officialWebsite: startup.officialWebsite,
      industry: startup.industry,
      headquarters: startup.headquarters,
      stage: startup.stage,
      description: startup.description,
      technologiesText: startup.technologies.join(", "),
      sourceUrl: startup.sourceUrls[0] ?? startup.officialWebsite,
      founderName: leadFounder?.fullName ?? "",
      founderRole: leadFounder?.role ?? "",
      founderBackground: leadFounder?.backgroundSummary ?? "",
      founderProfileUrl: leadFounder?.publicProfileUrl ?? "",
    });
    setEditOpen(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditError(null);
    if (!editForm.startupName.trim() || editForm.description.trim().length < 10) {
      setEditError("Startup name and a description of at least 10 characters are required.");
      return;
    }
    setSavingEdit(true);
    try {
      const ok = await updateCustomStartup({
        id: startup.id,
        startupName: editForm.startupName.trim(),
        officialWebsite: editForm.officialWebsite.trim(),
        industry: editForm.industry.trim(),
        headquarters: editForm.headquarters.trim(),
        stage: editForm.stage.trim(),
        description: editForm.description.trim(),
        technologies: editForm.technologiesText
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        sourceUrl: editForm.sourceUrl.trim(),
        founderName: editForm.founderName.trim() || undefined,
        founderRole: editForm.founderRole.trim() || undefined,
        founderBackground: editForm.founderBackground.trim(),
        founderProfileUrl: editForm.founderProfileUrl.trim(),
      });
      if (ok) {
        setEditOpen(false);
      } else {
        setEditError("Please verify all URLs and required fields.");
      }
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/startups"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Startup Directory
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={startup.officialWebsite}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Button type="button" variant="outline" size="sm">
              Official Website
              <ExternalLink className="h-3.5 w-3.5" />
            </Button>
          </a>
          {startup.careersUrl && (
            <a
              href={startup.careersUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button type="button" variant="outline" size="sm">
                Careers Page
                <ExternalLink className="h-3.5 w-3.5" />
              </Button>
            </a>
          )}
          {!startup.isSampleSeed && (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={openEditDialog}
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit Custom Startup
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={() => setConfirmDeleteOpen(true)}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Custom Startup
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Main Company Profile Card */}
      <Card>
        <CardHeader>
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  {startup.name}
                </h1>
                <Badge variant="blue">{startup.stage}</Badge>
                <Badge
                  variant={getVerificationBadgeVariant(startup.verificationStatus)}
                >
                  {startup.verificationStatus ?? "Verified Public Source"}
                </Badge>
                <Badge variant="outline">
                  {startup.isSampleSeed ? "Starter Research Pool" : "User Added"}
                </Badge>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                  <Building2 className="h-4 w-4 text-slate-400" />
                  {startup.industry}
                  {startup.subSector ? ` · ${startup.subSector}` : ""}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-slate-400" />
                  {startup.headquarters} ({startup.indiaHub})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-slate-400" />
                  Checked {startup.dataLastChecked} ({startup.dataConfidence} confidence)
                </span>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-5">
          <p className="text-sm leading-relaxed text-slate-700">
            {startup.description}
          </p>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs">
              <p>
                <strong className="text-slate-900">Stage & Funding:</strong>{" "}
                <span className="text-slate-700">{startup.fundingSummary}</span>
              </p>
              <p>
                <strong className="text-slate-900">Hiring Relevance:</strong>{" "}
                <span className="text-slate-700">{startup.hiringRelevance}</span>
              </p>
              <div className="flex items-center gap-2 pt-1">
                {startup.publicContactEmail ? (
                  <>
                    <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-700" />
                    <span className="font-mono text-slate-800">
                      {startup.publicContactEmail}
                    </span>
                    <Badge variant="success">Public Company Contact</Badge>
                  </>
                ) : (
                  <>
                    <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600" />
                    <span className="text-slate-600">
                      Public company contact email unavailable
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-4 text-xs">
              <p className="font-semibold uppercase tracking-wider text-slate-500">
                Company Source References
              </p>
              <ul className="space-y-1.5">
                {startup.sourceUrls.map((url) => (
                  <li key={url}>
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
                    >
                      {url.replace(/^https?:\/\//, "")}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Technologies & Stack
            </p>
            <div className="flex flex-wrap gap-1.5">
              {startup.technologies.map((tech) => (
                <Badge key={tech} variant="secondary">
                  {tech}
                </Badge>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Associated Founders Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
            <Users className="h-5 w-5 text-slate-500" />
            Verified Founders ({teamFounders.length})
          </h2>
        </div>

        {teamFounders.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No founders indexed for this startup yet"
            description="Founder records require verified public attribution."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {teamFounders.map((founder) => {
              const outreachRecord = outreachMap.get(founder.id);
              const isSaved = Boolean(outreachRecord);

              return (
                <Card key={founder.id} className="flex flex-col justify-between">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <Link
                          href={`/founders/${founder.id}`}
                          className="text-base font-semibold text-slate-900 hover:text-primary hover:underline"
                        >
                          {founder.fullName}
                        </Link>
                        <p className="text-xs text-slate-600">{founder.role}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge
                          variant={getVerificationBadgeVariant(
                            founder.verificationStatus
                          )}
                        >
                          {founder.verificationStatus ?? "Verified Public Source"}
                        </Badge>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-3 text-xs">
                    <p className="leading-relaxed text-slate-700">
                      {founder.backgroundSummary.trim() ||
                        "Public founder biography unavailable in verified sources."}
                    </p>

                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-slate-600">
                          Email availability:
                        </span>
                        <Badge
                          variant={getVerificationBadgeVariant(
                            founder.emailVerificationStatus
                          )}
                        >
                          {founder.emailAvailability} · {founder.emailVerificationStatus}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-1.5 text-slate-700">
                        {founder.publicEmail ? (
                          <>
                            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                            <span className="font-mono">{founder.publicEmail}</span>
                          </>
                        ) : (
                          <>
                            <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                            <span>Personal founder email unavailable</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1 border-t border-slate-100 pt-2.5 text-[11px] text-slate-600">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span>
                          Provenance: checked {founder.dataLastChecked} (
                          {founder.dataConfidence})
                        </span>
                        {founder.publicProfileUrl ? (
                          <a
                            href={founder.publicProfileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                          >
                            {founder.profileAvailability}
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : (
                          <span className="text-slate-500">
                            Public profile unavailable
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-slate-700">Sources:</span>
                        {founder.sourceUrls.map((url) => (
                          <a
                            key={url}
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 hover:underline"
                          >
                            {url.replace(/^https?:\/\//, "")}
                            <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                      <Button
                        type="button"
                        variant={isSaved ? "secondary" : "outline"}
                        size="sm"
                        aria-label={
                          isSaved
                            ? `Remove ${founder.fullName} from saved`
                            : `Save ${founder.fullName}`
                        }
                        onClick={async () => {
                          if (isSaved) {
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
                        {isSaved ? (
                          <>
                            <BookmarkCheck className="h-3.5 w-3.5 text-blue-700" />
                            Saved ({outreachRecord?.status})
                          </>
                        ) : (
                          <>
                            <Bookmark className="h-3.5 w-3.5" />
                            Save Founder
                          </>
                        )}
                      </Button>

                      <div className="flex items-center gap-2">
                        <Link href={`/founders/${founder.id}`}>
                          <Button type="button" variant="outline" size="sm">
                            Founder Profile
                          </Button>
                        </Link>
                        <Link href={`/email-studio?founderId=${founder.id}`}>
                          <Button type="button" size="sm">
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

      <ConfirmDialog
        open={confirmDeleteOpen}
        onOpenChange={setConfirmDeleteOpen}
        title={`Delete custom startup "${startup.name}"?`}
        description="This permanently removes this custom startup and its associated founder record from your workspace."
        confirmLabel="Delete Startup"
        destructive={true}
        loading={deleting}
        onConfirm={() => handleDeleteCustom()}
      />

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Edit Custom Startup</DialogTitle>
            <DialogDescription>
              Update verified company details, stack, or source citation URLs.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} noValidate className="space-y-3.5">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="edit-st-name">Startup Name *</Label>
                <Input
                  id="edit-st-name"
                  value={editForm.startupName}
                  onChange={(e) =>
                    setEditForm({ ...editForm, startupName: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="edit-st-site">Official Website *</Label>
                <Input
                  id="edit-st-site"
                  value={editForm.officialWebsite}
                  onChange={(e) =>
                    setEditForm({ ...editForm, officialWebsite: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="edit-st-ind">Industry *</Label>
                <Input
                  id="edit-st-ind"
                  value={editForm.industry}
                  onChange={(e) =>
                    setEditForm({ ...editForm, industry: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="edit-st-hq">Headquarters *</Label>
                <Input
                  id="edit-st-hq"
                  value={editForm.headquarters}
                  onChange={(e) =>
                    setEditForm({ ...editForm, headquarters: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="edit-st-stage">Stage *</Label>
                <Input
                  id="edit-st-stage"
                  value={editForm.stage}
                  onChange={(e) =>
                    setEditForm({ ...editForm, stage: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="edit-st-src">Verification Source URL *</Label>
                <Input
                  id="edit-st-src"
                  value={editForm.sourceUrl}
                  onChange={(e) =>
                    setEditForm({ ...editForm, sourceUrl: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="edit-st-desc">Verified Description *</Label>
              <Textarea
                id="edit-st-desc"
                rows={2}
                value={editForm.description}
                onChange={(e) =>
                  setEditForm({ ...editForm, description: e.target.value })
                }
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="edit-st-tech">Technologies (comma-separated)</Label>
              <Input
                id="edit-st-tech"
                value={editForm.technologiesText}
                onChange={(e) =>
                  setEditForm({ ...editForm, technologiesText: e.target.value })
                }
              />
            </div>

            <div className="grid gap-3 border-t border-slate-200 pt-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="edit-fnd-name">Founder Name</Label>
                <Input
                  id="edit-fnd-name"
                  value={editForm.founderName}
                  onChange={(e) =>
                    setEditForm({ ...editForm, founderName: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="edit-fnd-role">Founder Role</Label>
                <Input
                  id="edit-fnd-role"
                  value={editForm.founderRole}
                  onChange={(e) =>
                    setEditForm({ ...editForm, founderRole: e.target.value })
                  }
                />
              </div>
            </div>

            {editError && (
              <p role="alert" className="text-xs text-red-700">
                {editError}
              </p>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={savingEdit}>
                {savingEdit ? "Saving changes..." : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
