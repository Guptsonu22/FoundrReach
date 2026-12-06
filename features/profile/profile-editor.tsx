"use client";

import React, { useState } from "react";
import { Loader2, Plus, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { TagInput } from "@/components/ui/tag-input";
import { ResumeUploader } from "@/features/profile/resume-uploader";
import type { ParsedResumeResult, UserProfile } from "@/types";

const SKILL_SUGGESTIONS = [
  "TypeScript",
  "React",
  "Next.js",
  "Python",
  "Go",
  "PostgreSQL",
  "AI Agents",
  "PyTorch",
  "Docker",
  "Product Engineering",
];

const LOCATION_SUGGESTIONS = [
  "Bengaluru",
  "Mumbai",
  "Delhi NCR",
  "Hyderabad",
  "Chennai",
  "Remote",
];

const STAGE_SUGGESTIONS = [
  "Seed",
  "Series A",
  "Series B",
  "Series C",
  "Bootstrapped",
];

const INTEREST_SUGGESTIONS = [
  "Artificial Intelligence",
  "Developer Tools",
  "FinTech",
  "Open Source",
  "SpaceTech",
  "CleanTech & EV",
  "SaaS",
  "EdTech",
];

export function ProfileEditor({
  initialProfile,
  onSave,
  showResumeUploader = true,
  saveLabel = "Save Profile & Rank Founders",
}: {
  initialProfile: UserProfile;
  onSave: (profile: UserProfile) => Promise<boolean>;
  showResumeUploader?: boolean;
  saveLabel?: string;
}) {
  const [form, setForm] = useState<UserProfile>(initialProfile);
  const [saving, setSaving] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const applyParsedResume = (parsed: ParsedResumeResult) => {
    setForm((prev) => ({
      ...prev,
      fullName: parsed.fullName.value || prev.fullName,
      email: parsed.email.value || prev.email,
      university: parsed.university.value || prev.university,
      graduationYear: parsed.graduationYear.value || prev.graduationYear,
      education:
        parsed.university.value
          ? [
              {
                institution: parsed.university.value,
                degree: parsed.educationSummary.value || "Degree / Program",
                graduationYear: parsed.graduationYear.value || undefined,
              },
            ]
          : prev.education,
      skills:
        parsed.skills.value.length > 0
          ? Array.from(new Set([...parsed.skills.value]))
          : prev.skills,
      technologies:
        parsed.technologies.value.length > 0
          ? Array.from(new Set([...parsed.technologies.value]))
          : prev.technologies,
      previousCompanies:
        parsed.previousCompanies.value.length > 0
          ? parsed.previousCompanies.value
          : prev.previousCompanies,
      experience:
        parsed.experienceEntries.value.length > 0
          ? parsed.experienceEntries.value
          : prev.experience,
      projects:
        parsed.projects.value.length > 0
          ? parsed.projects.value
          : prev.projects,
      resumeFileName: parsed.fileName,
      resumeParsedAt: new Date().toISOString(),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    if (!form.fullName.trim()) {
      setValidationError("Full name is required.");
      return;
    }
    if (!form.email.trim() || !form.email.includes("@")) {
      setValidationError("A valid email address is required.");
      return;
    }
    setSaving(true);
    try {
      await onSave(form);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {showResumeUploader && (
        <Card>
          <CardHeader>
            <CardTitle>Resume Upload & Fact Extraction</CardTitle>
            <CardDescription>
              Upload a PDF, DOCX, or TXT CV to pre-fill verified fields. Review any
              uncertain tags before saving.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResumeUploader onParsed={applyParsedResume} />
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Identity & Academic Background</CardTitle>
          <CardDescription>
            Used to identify shared institutions, roles, and grounded introduction facts.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="prof-fullname">Full Name *</Label>
            <Input
              id="prof-fullname"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              placeholder="Ananya Verma"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prof-email">Email Address *</Label>
            <Input
              id="prof-email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="ananya@example.com"
              required
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="prof-headline">Professional Headline</Label>
            <Input
              id="prof-headline"
              value={form.headline}
              onChange={(e) => setForm({ ...form, headline: e.target.value })}
              placeholder="Full-Stack Engineer | TypeScript, Next.js & Applied AI"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prof-university">University / College</Label>
            <Input
              id="prof-university"
              value={form.university}
              onChange={(e) => setForm({ ...form, university: e.target.value })}
              placeholder="IIT Bombay / BITS Pilani / NIT Trichy"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="prof-grad-year">Graduation Year</Label>
              <Input
                id="prof-grad-year"
                value={form.graduationYear}
                onChange={(e) =>
                  setForm({ ...form, graduationYear: e.target.value })
                }
                placeholder="2025"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prof-yoe">Years Experience</Label>
              <Input
                id="prof-yoe"
                type="number"
                min={0}
                max={40}
                step={0.5}
                value={form.yearsOfExperience}
                onChange={(e) =>
                  setForm({
                    ...form,
                    yearsOfExperience: Number(e.target.value) || 0,
                  })
                }
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Skills, Technologies & Past Companies</CardTitle>
          <CardDescription>
            Matching engine scores overlap against startup tech stacks and founder backgrounds.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-1.5">
            <Label htmlFor="prof-skills">Core Skills</Label>
            <TagInput
              id="prof-skills"
              values={form.skills}
              onChange={(skills) => setForm({ ...form, skills })}
              suggestions={SKILL_SUGGESTIONS}
              placeholder="Add skill (e.g. TypeScript, Product Engineering)..."
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prof-tech">Technologies & Frameworks</Label>
            <TagInput
              id="prof-tech"
              values={form.technologies}
              onChange={(technologies) => setForm({ ...form, technologies })}
              suggestions={["Next.js", "PostgreSQL", "PyTorch", "Kubernetes", "FastAPI"]}
              placeholder="Add technology (e.g. Next.js, PostgreSQL)..."
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prof-companies">Previous Companies / Internships</Label>
            <TagInput
              id="prof-companies"
              values={form.previousCompanies}
              onChange={(previousCompanies) =>
                setForm({ ...form, previousCompanies })
              }
              placeholder="Add organization name and press Enter..."
            />
          </div>

          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <Label>Key Projects (used only as verified outreach proof)</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setForm({
                    ...form,
                    projects: [
                      ...form.projects,
                      { name: "", description: "", technologies: [] },
                    ],
                  })
                }
              >
                <Plus className="h-3.5 w-3.5" />
                Add project
              </Button>
            </div>

            {form.projects.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-200 p-4 text-xs text-slate-500">
                No projects listed yet. Adding 1 to 2 real projects gives cold emails concrete technical proof.
              </p>
            ) : (
              <div className="space-y-3">
                {form.projects.map((proj, index) => (
                  <div
                    key={index}
                    className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center gap-2">
                      <Input
                        value={proj.name}
                        onChange={(e) => {
                          const next = [...form.projects];
                          next[index] = { ...proj, name: e.target.value };
                          setForm({ ...form, projects: next });
                        }}
                        placeholder="Project name"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label="Remove project"
                        onClick={() =>
                          setForm({
                            ...form,
                            projects: form.projects.filter((_, i) => i !== index),
                          })
                        }
                      >
                        <Trash2 className="h-4 w-4 text-slate-500" />
                      </Button>
                    </div>
                    <Textarea
                      rows={2}
                      value={proj.description}
                      onChange={(e) => {
                        const next = [...form.projects];
                        next[index] = { ...proj, description: e.target.value };
                        setForm({ ...form, projects: next });
                      }}
                      placeholder="Concise factual summary of what you built and the stack used..."
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Startup Preferences & Career Goals</CardTitle>
          <CardDescription>
            Guides location compatibility, stage weighting, and target role framing.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="prof-roles">Preferred Roles</Label>
              <TagInput
                id="prof-roles"
                values={form.preferredRoles}
                onChange={(preferredRoles) =>
                  setForm({ ...form, preferredRoles })
                }
                suggestions={[
                  "Founding Engineer",
                  "Full-Stack Engineer",
                  "AI Engineer",
                  "Product Engineer",
                ]}
                placeholder="e.g. Founding Engineer"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prof-locations">Preferred Locations</Label>
              <TagInput
                id="prof-locations"
                values={form.preferredLocations}
                onChange={(preferredLocations) =>
                  setForm({ ...form, preferredLocations })
                }
                suggestions={LOCATION_SUGGESTIONS}
                placeholder="e.g. Bengaluru, Mumbai, Remote"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prof-stages">Preferred Startup Stages</Label>
              <TagInput
                id="prof-stages"
                values={form.preferredStages}
                onChange={(preferredStages) =>
                  setForm({ ...form, preferredStages })
                }
                suggestions={STAGE_SUGGESTIONS}
                placeholder="e.g. Seed, Series A"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prof-interests">Domain Interests</Label>
              <TagInput
                id="prof-interests"
                values={form.interests}
                onChange={(interests) => setForm({ ...form, interests })}
                suggestions={INTEREST_SUGGESTIONS}
                placeholder="e.g. AI Agents, FinTech, Developer Tools"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prof-goals">Career Goals (2 to 3 honest sentences)</Label>
            <Textarea
              id="prof-goals"
              rows={3}
              value={form.careerGoals}
              onChange={(e) => setForm({ ...form, careerGoals: e.target.value })}
              placeholder="Describe the problems you want to work on and the type of founding team you want to join."
            />
          </div>
        </CardContent>
      </Card>

      {validationError && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
        >
          {validationError}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-3">
        <Button type="submit" size="lg" disabled={saving}>
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Saving profile...
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              {saveLabel}
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
