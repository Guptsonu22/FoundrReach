"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  FileUp,
  SlidersHorizontal,
  Sparkles,
  UserCheck,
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
import { ProfileCompletionCard } from "@/features/profile/profile-completion-card";
import { ProfileEditor } from "@/features/profile/profile-editor";
import {
  ResumeConfirmationPanel,
  type ConfirmedResumeData,
} from "@/features/profile/resume-confirmation-panel";
import { ResumeUploader } from "@/features/profile/resume-uploader";
import { useFoundrReach } from "@/hooks/use-foundrreach";
import type { ParsedResumeResult, UserProfile } from "@/types";

export default function OnboardingPage() {
  const router = useRouter();
  const { loading, profile, updateProfile, matches } = useFoundrReach();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [parsedResume, setParsedResume] = useState<ParsedResumeResult | null>(
    null
  );
  const [draftProfile, setDraftProfile] = useState<UserProfile | null>(null);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const workingProfile = draftProfile ?? profile;

  const handleConfirmResume = (confirmed: ConfirmedResumeData) => {
    setDraftProfile({
      ...workingProfile,
      fullName: confirmed.fullName || workingProfile.fullName,
      email: confirmed.email || workingProfile.email,
      university: confirmed.university || workingProfile.university,
      graduationYear: confirmed.graduationYear || workingProfile.graduationYear,
      education: confirmed.university
        ? [
            {
              institution: confirmed.university,
              degree: confirmed.educationSummary || "Degree / Program",
              graduationYear: confirmed.graduationYear || undefined,
            },
          ]
        : workingProfile.education,
      skills: confirmed.skills,
      technologies: confirmed.technologies,
      previousCompanies: confirmed.previousCompanies,
      experience: confirmed.experience,
      projects: confirmed.projects,
      resumeFileName: confirmed.fileName,
      resumeParsedAt: new Date().toISOString(),
    });
    setParsedResume(null);
    setStep(3);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <Badge variant="blue">Onboarding Wizard</Badge>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Add your background
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Upload your CV, confirm extracted facts in an editable review screen, and pick target Indian startup roles and cities.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant={step === 1 ? "default" : "outline"}
            size="sm"
            onClick={() => setStep(1)}
          >
            <Sparkles className="h-4 w-4" />
            1. Welcome
          </Button>
          <Button
            type="button"
            variant={step === 2 ? "default" : "outline"}
            size="sm"
            onClick={() => setStep(2)}
          >
            <FileUp className="h-4 w-4" />
            2. Resume Upload & Confirm
          </Button>
          <Button
            type="button"
            variant={step === 3 ? "default" : "outline"}
            size="sm"
            onClick={() => setStep(3)}
          >
            <SlidersHorizontal className="h-4 w-4" />
            3. Edit & Save Profile
          </Button>
        </div>
      </div>

      {step === 1 && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle>Welcome to FoundrReach</CardTitle>
              <CardDescription>
                Choose how you want to initialize your verified candidate background before ranking Indian startup founders.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-5">
                  <p className="text-sm font-semibold text-slate-900">
                    Option A: Upload Resume (Recommended)
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    Parse PDF, DOCX, or TXT locally. Review and edit every extracted field in a confirmation screen before saving.
                  </p>
                  <Button
                    type="button"
                    className="mt-4 w-full"
                    onClick={() => setStep(2)}
                  >
                    Upload & Review CV
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <p className="text-sm font-semibold text-slate-900">
                    Option B: Manual Profile Setup
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    Edit your skills, experience, projects, preferred roles, and preferred Indian cities directly.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    className="mt-4 w-full"
                    onClick={() => setStep(3)}
                  >
                    <UserCheck className="h-4 w-4" />
                    Edit Profile Manually
                  </Button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50/60 p-4 text-xs text-blue-950">
                <span>
                  Want to inspect existing matches using the current profile first?
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="bg-white"
                  onClick={() => router.push("/recommendations")}
                >
                  <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                  View {matches.length} Ranked Founders
                </Button>
              </div>
            </CardContent>
          </Card>

          <div className="lg:col-span-5">
            <ProfileCompletionCard profile={workingProfile} />
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Step 2: Upload Resume & Confirm Extracted Facts</CardTitle>
              <CardDescription>
                Supports PDF, DOCX, and TXT up to 5 MB. Nothing is saved to your profile until you review and confirm below.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <ResumeUploader onParsed={(res) => setParsedResume(res)} />
              {!parsedResume && (
                <div className="flex justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setStep(3)}
                  >
                    Skip upload & edit manually
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {parsedResume && (
            <ResumeConfirmationPanel
              key={parsedResume.fileName + parsedResume.charCount}
              parsed={parsedResume}
              onConfirm={handleConfirmResume}
              onCancel={() => setParsedResume(null)}
            />
          )}
        </div>
      )}

      {step === 3 && (
        <ProfileEditor
          key={workingProfile.updatedAt + (workingProfile.resumeParsedAt ?? "")}
          initialProfile={workingProfile}
          showResumeUploader={false}
          saveLabel="Save Profile & View Ranked Founders"
          onSave={async (next) => {
            const ok = await updateProfile(next);
            if (ok) {
              setDraftProfile(null);
              router.push("/recommendations");
            }
            return ok;
          }}
        />
      )}
    </div>
  );
}
