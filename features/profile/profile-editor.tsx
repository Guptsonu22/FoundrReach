"use client";

import React, { useState } from "react";
import { Loader2, Plus, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TagInput } from "@/components/ui/tag-input";
import { Textarea } from "@/components/ui/textarea";
import { ProfileCompletionCard } from "@/features/profile/profile-completion-card";
import {
  ResumeConfirmationPanel,
  type ConfirmedResumeData,
} from "@/features/profile/resume-confirmation-panel";
import { ResumeUploader } from "@/features/profile/resume-uploader";
import { cn } from "@/lib/utils";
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

const ROLE_OPTIONS = [
  "Founding Engineer",
  "Full-Stack Engineer",
  "Backend Engineer",
  "Frontend Engineer",
  "AI / ML Engineer",
  "Product Engineer",
  "Software Engineer Intern",
];

const CITY_OPTIONS = [
  "Bengaluru",
  "Mumbai",
  "Delhi NCR",
  "Hyderabad",
  "Chennai",
  "Pune",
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

function toggleArrayChoice(items: string[], choice: string): string[] {
  const exists = items.some((x) => x.toLowerCase() === choice.toLowerCase());
  if (exists) {
    return items.filter((x) => x.toLowerCase() !== choice.toLowerCase());
  }
  return [...items, choice];
}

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
  const [pendingParsed, setPendingParsed] = useState<ParsedResumeResult | null>(
    null
  );
  const [saving, setSaving] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleConfirmExtracted = (confirmed: ConfirmedResumeData) => {
    setForm((prev) => ({
      ...prev,
      fullName: confirmed.fullName || prev.fullName,
      email: confirmed.email || prev.email,
      university: confirmed.university || prev.university,
      graduationYear: confirmed.graduationYear || prev.graduationYear,
      education: confirmed.university
        ? [
            {
              institution: confirmed.university,
              degree: confirmed.educationSummary || "Degree / Program",
              graduationYear: confirmed.graduationYear || undefined,
            },
          ]
        : prev.education,
      skills: confirmed.skills,
      technologies: confirmed.technologies,
      previousCompanies: confirmed.previousCompanies,
      experience: confirmed.experience,
      projects: confirmed.projects,
      resumeFileName: confirmed.fileName,
      resumeParsedAt: new Date().toISOString(),
    }));
    setPendingParsed(null);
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
      const cleanedExp = form.experience.filter(
        (item) => item.company.trim() || item.role.trim()
      );
      const derivedCompanies = Array.from(
        new Set([
          ...form.previousCompanies,
          ...cleanedExp.map((e) => e.company.trim()).filter(Boolean),
        ])
      );

      await onSave({
        ...form,
        experience: cleanedExp,
        previousCompanies: derivedCompanies,
        projects: form.projects.filter((p) => p.name.trim()),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <ProfileCompletionCard profile={form} />

      {showResumeUploader && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-4">
            <div>
              <CardTitle>Resume Upload & Fact Extraction</CardTitle>
              <CardDescription>
                Upload a PDF, DOCX, or TXT CV. Extracted details open in an editable
                confirmation screen before being applied to your profile.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            <ResumeUploader onParsed={(res) => setPendingParsed(res)} />

            {pendingParsed && (
              <ResumeConfirmationPanel
                key={pendingParsed.fileName + pendingParsed.charCount}
                parsed={pendingParsed}
                onConfirm={handleConfirmExtracted}
                onCancel={() => setPendingParsed(null)}
              />
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-4">
          <div>
            <CardTitle>Identity & Academic Background</CardTitle>
            <CardDescription>
              Used to identify shared institutions, roles, and grounded introduction facts.
            </CardDescription>
          </div>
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
        <CardHeader className="flex flex-row items-center justify-between pb-4">
          <div>
            <CardTitle>Skills, Experience & Projects</CardTitle>
            <CardDescription>
              Matching engine scores overlap against startup tech stacks and founder backgrounds.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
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

          {/* Work Experience Editor */}
          <div className="space-y-3 border-t border-slate-100 pt-4">
            <div className="flex items-center justify-between">
              <Label>Work Experience & Internships</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setForm({
                    ...form,
                    experience: [
                      ...form.experience,
                      { company: "", role: "", duration: "", summary: "" },
                    ],
                  })
                }
              >
                <Plus className="h-3.5 w-3.5" />
                Add experience
              </Button>
            </div>

            {form.experience.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-200 p-4 text-xs text-slate-500">
                No experience entries added yet. Add internships, full-time roles, or freelance work.
              </p>
            ) : (
              <div className="space-y-3">
                {form.experience.map((exp, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5"
                  >
                    <div className="grid gap-2 sm:grid-cols-12">
                      <Input
                        className="sm:col-span-4"
                        value={exp.role}
                        onChange={(e) => {
                          const next = [...form.experience];
                          next[idx] = { ...exp, role: e.target.value };
                          setForm({ ...form, experience: next });
                        }}
                        placeholder="Role (e.g. Software Intern)"
                      />
                      <Input
                        className="sm:col-span-4"
                        value={exp.company}
                        onChange={(e) => {
                          const next = [...form.experience];
                          next[idx] = { ...exp, company: e.target.value };
                          setForm({ ...form, experience: next });
                        }}
                        placeholder="Company"
                      />
                      <Input
                        className="sm:col-span-3"
                        value={exp.duration ?? ""}
                        onChange={(e) => {
                          const next = [...form.experience];
                          next[idx] = { ...exp, duration: e.target.value };
                          setForm({ ...form, experience: next });
                        }}
                        placeholder="Duration (e.g. 2024)"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="sm:col-span-1"
                        aria-label="Remove experience"
                        onClick={() =>
                          setForm({
                            ...form,
                            experience: form.experience.filter((_, i) => i !== idx),
                          })
                        }
                      >
                        <Trash2 className="h-4 w-4 text-slate-500" />
                      </Button>
                    </div>
                    <Textarea
                      rows={2}
                      value={exp.summary ?? ""}
                      onChange={(e) => {
                        const next = [...form.experience];
                        next[idx] = { ...exp, summary: e.target.value };
                        setForm({ ...form, experience: next });
                      }}
                      placeholder="Concise factual summary of your work..."
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prof-companies">Previous Companies / Organizations</Label>
            <TagInput
              id="prof-companies"
              values={form.previousCompanies}
              onChange={(previousCompanies) =>
                setForm({ ...form, previousCompanies })
              }
              placeholder="Add organization name and press Enter..."
            />
          </div>

          <div className="space-y-3 border-t border-slate-100 pt-4">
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
        <CardHeader className="flex flex-row items-center justify-between pb-4">
          <div>
            <CardTitle>Preferred Roles, Cities & Career Goals</CardTitle>
            <CardDescription>
              Select target engineering roles and Indian startup hubs for matching compatibility.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Preferred Job Roles Multi-Select + TagInput */}
          <div className="space-y-2">
            <Label htmlFor="prof-roles">Preferred Job Roles</Label>
            <div className="flex flex-wrap gap-2">
              {ROLE_OPTIONS.map((role) => {
                const selected = form.preferredRoles.some(
                  (r) => r.toLowerCase() === role.toLowerCase()
                );
                return (
                  <button
                    key={role}
                    type="button"
                    aria-pressed={selected}
                    onClick={() =>
                      setForm({
                        ...form,
                        preferredRoles: toggleArrayChoice(form.preferredRoles, role),
                      })
                    }
                    className={cn(
                      "rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                      selected
                        ? "border-blue-600 bg-blue-50 text-blue-800"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    )}
                  >
                    {role}
                  </button>
                );
              })}
            </div>
            <TagInput
              id="prof-roles"
              values={form.preferredRoles}
              onChange={(preferredRoles) =>
                setForm({ ...form, preferredRoles })
              }
              placeholder="Add custom role and press Enter..."
            />
          </div>

          {/* Preferred Cities Multi-Select + TagInput */}
          <div className="space-y-2">
            <Label htmlFor="prof-locations">Preferred Cities</Label>
            <div className="flex flex-wrap gap-2">
              {CITY_OPTIONS.map((city) => {
                const selected = form.preferredLocations.some(
                  (c) => c.toLowerCase() === city.toLowerCase()
                );
                return (
                  <button
                    key={city}
                    type="button"
                    aria-pressed={selected}
                    onClick={() =>
                      setForm({
                        ...form,
                        preferredLocations: toggleArrayChoice(
                          form.preferredLocations,
                          city
                        ),
                      })
                    }
                    className={cn(
                      "rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                      selected
                        ? "border-blue-600 bg-blue-50 text-blue-800"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    )}
                  >
                    {city}
                  </button>
                );
              })}
            </div>
            <TagInput
              id="prof-locations"
              values={form.preferredLocations}
              onChange={(preferredLocations) =>
                setForm({ ...form, preferredLocations })
              }
              placeholder="Add another city and press Enter..."
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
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
