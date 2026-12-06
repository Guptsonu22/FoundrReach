"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TagInput } from "@/components/ui/tag-input";
import { Textarea } from "@/components/ui/textarea";
import type {
  ExperienceEntry,
  ParsedResumeResult,
  ProjectEntry,
} from "@/types";

export interface ConfirmedResumeData {
  fileName: string;
  fullName: string;
  email: string;
  university: string;
  graduationYear: string;
  educationSummary: string;
  skills: string[];
  technologies: string[];
  previousCompanies: string[];
  experience: ExperienceEntry[];
  projects: ProjectEntry[];
}

export function ResumeConfirmationPanel({
  parsed,
  onConfirm,
  onCancel,
}: {
  parsed: ParsedResumeResult;
  onConfirm: (confirmed: ConfirmedResumeData) => void;
  onCancel: () => void;
}) {
  const [fullName, setFullName] = useState(parsed.fullName.value);
  const [email, setEmail] = useState(parsed.email.value);
  const [university, setUniversity] = useState(parsed.university.value);
  const [graduationYear, setGraduationYear] = useState(
    parsed.graduationYear.value
  );
  const [educationSummary, setEducationSummary] = useState(
    parsed.educationSummary.value
  );
  const [skills, setSkills] = useState<string[]>(parsed.skills.value);
  const [technologies, setTechnologies] = useState<string[]>(
    parsed.technologies.value
  );
  const [previousCompanies, setPreviousCompanies] = useState<string[]>(
    parsed.previousCompanies.value
  );
  const [experience, setExperience] = useState<ExperienceEntry[]>(
    parsed.experienceEntries.value
  );
  const [projects, setProjects] = useState<ProjectEntry[]>(
    parsed.projects.value
  );
  const [showRawPreview, setShowRawPreview] = useState(false);

  return (
    <Card className="border-blue-200 bg-blue-50/30 shadow-soft">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <Badge variant="blue">Confirmation Required Before Saving</Badge>
            <CardTitle className="mt-2">
              Review Extracted Details from {parsed.fileName}
            </CardTitle>
            <CardDescription>
              Verify, correct, or remove any extracted field below. Missing fields were left blank and never invented.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowRawPreview((v) => !v)}
          >
            <Eye className="h-3.5 w-3.5" />
            {showRawPreview ? "Hide Raw Text" : "Inspect Extracted Text"}
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        {parsed.warnings.length > 0 && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <div>
                <p className="font-semibold">Uncertain fields flagged for review:</p>
                <ul className="mt-1 list-disc space-y-0.5 pl-4">
                  {parsed.warnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {showRawPreview && (
          <pre className="max-h-48 overflow-auto whitespace-pre-wrap rounded-lg border border-slate-200 bg-white p-3 font-mono text-[11px] text-slate-700">
            {parsed.rawTextPreview}
          </pre>
        )}

        <div className="grid gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="conf-name">Extracted Full Name</Label>
              <Badge variant={parsed.fullName.uncertain ? "warning" : "success"}>
                {parsed.fullName.uncertain ? "Verify" : "Detected"}
              </Badge>
            </div>
            <Input
              id="conf-name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Not detected - enter manually"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="conf-email">Extracted Email</Label>
              <Badge variant={parsed.email.uncertain ? "warning" : "success"}>
                {parsed.email.uncertain ? "Verify" : "Detected"}
              </Badge>
            </div>
            <Input
              id="conf-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Not detected - enter manually"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="conf-uni">University / Institution</Label>
              <Badge variant={parsed.university.uncertain ? "warning" : "success"}>
                {parsed.university.uncertain ? "Verify" : "Detected"}
              </Badge>
            </div>
            <Input
              id="conf-uni"
              value={university}
              onChange={(e) => setUniversity(e.target.value)}
              placeholder="Not detected - enter manually"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="conf-grad">Graduation Year</Label>
              <Badge
                variant={parsed.graduationYear.uncertain ? "warning" : "success"}
              >
                {parsed.graduationYear.uncertain ? "Verify" : "Detected"}
              </Badge>
            </div>
            <Input
              id="conf-grad"
              value={graduationYear}
              onChange={(e) => setGraduationYear(e.target.value)}
              placeholder="e.g. 2025"
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="conf-edusum">Education Summary</Label>
            <Input
              id="conf-edusum"
              value={educationSummary}
              onChange={(e) => setEducationSummary(e.target.value)}
              placeholder="Degree / program summary"
            />
          </div>
        </div>

        <div className="grid gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Extracted Skills ({skills.length})</Label>
            <TagInput
              values={skills}
              onChange={setSkills}
              placeholder="Add or adjust skills..."
            />
          </div>

          <div className="space-y-1.5">
            <Label>Extracted Technologies ({technologies.length})</Label>
            <TagInput
              values={technologies}
              onChange={setTechnologies}
              placeholder="Add or adjust technologies..."
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label>Detected Previous Companies ({previousCompanies.length})</Label>
            <TagInput
              values={previousCompanies}
              onChange={setPreviousCompanies}
              placeholder="Add or remove companies..."
            />
          </div>
        </div>

        {/* Editable Experience Entries */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
          <div className="flex items-center justify-between">
            <Label>Extracted Experience ({experience.length})</Label>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setExperience([
                  ...experience,
                  { company: "", role: "", duration: "", summary: "" },
                ])
              }
            >
              <Plus className="h-3.5 w-3.5" />
              Add role
            </Button>
          </div>
          {experience.length === 0 ? (
            <p className="text-xs text-slate-500">
              No structured experience entries isolated automatically. Add any roles manually if needed.
            </p>
          ) : (
            <div className="space-y-2.5">
              {experience.map((exp, idx) => (
                <div
                  key={idx}
                  className="grid gap-2 rounded-lg border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-12"
                >
                  <Input
                    className="sm:col-span-5"
                    value={exp.role}
                    onChange={(e) => {
                      const next = [...experience];
                      next[idx] = { ...exp, role: e.target.value };
                      setExperience(next);
                    }}
                    placeholder="Role"
                  />
                  <Input
                    className="sm:col-span-6"
                    value={exp.company}
                    onChange={(e) => {
                      const next = [...experience];
                      next[idx] = { ...exp, company: e.target.value };
                      setExperience(next);
                    }}
                    placeholder="Company"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="sm:col-span-1"
                    aria-label="Remove extracted experience"
                    onClick={() =>
                      setExperience(experience.filter((_, i) => i !== idx))
                    }
                  >
                    <Trash2 className="h-4 w-4 text-slate-500" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Editable Extracted Projects */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
          <div className="flex items-center justify-between">
            <Label>Extracted Projects ({projects.length})</Label>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setProjects([
                  ...projects,
                  { name: "", description: "", technologies: [] },
                ])
              }
            >
              <Plus className="h-3.5 w-3.5" />
              Add project
            </Button>
          </div>
          {projects.length === 0 ? (
            <p className="text-xs text-slate-500">
              No projects isolated automatically. Add real projects manually if desired.
            </p>
          ) : (
            <div className="space-y-2.5">
              {projects.map((proj, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <Input
                      value={proj.name}
                      onChange={(e) => {
                        const next = [...projects];
                        next[idx] = { ...proj, name: e.target.value };
                        setProjects(next);
                      }}
                      placeholder="Project name"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Remove extracted project"
                      onClick={() =>
                        setProjects(projects.filter((_, i) => i !== idx))
                      }
                    >
                      <Trash2 className="h-4 w-4 text-slate-500" />
                    </Button>
                  </div>
                  <Textarea
                    rows={2}
                    value={proj.description}
                    onChange={(e) => {
                      const next = [...projects];
                      next[idx] = { ...proj, description: e.target.value };
                      setProjects(next);
                    }}
                    placeholder="Project summary"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            <X className="h-4 w-4" />
            Discard Extraction
          </Button>
          <Button
            type="button"
            onClick={() =>
              onConfirm({
                fileName: parsed.fileName,
                fullName: fullName.trim(),
                email: email.trim(),
                university: university.trim(),
                graduationYear: graduationYear.trim(),
                educationSummary: educationSummary.trim(),
                skills,
                technologies,
                previousCompanies,
                experience: experience.filter(
                  (e) => e.company.trim() || e.role.trim()
                ),
                projects: projects.filter((p) => p.name.trim()),
              })
            }
          >
            <CheckCircle2 className="h-4 w-4" />
            Confirm & Apply to Profile
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
