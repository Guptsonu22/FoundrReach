"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, FileUp, Sparkles, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useFoundrReach } from "@/hooks/use-foundrreach";
import { ProfileEditor } from "@/features/profile/profile-editor";

export default function OnboardingPage() {
  const router = useRouter();
  const { loading, profile, updateProfile, matches } = useFoundrReach();
  const [step, setStep] = useState<1 | 2>(1);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Badge variant="blue">Onboarding Wizard</Badge>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Add your background
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Upload your CV or fill out your profile manually. Every recommendation and email draft uses only verified facts from this step.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant={step === 1 ? "default" : "outline"}
            size="sm"
            onClick={() => setStep(1)}
          >
            <FileUp className="h-4 w-4" />
            1. Intro & Setup
          </Button>
          <Button
            type="button"
            variant={step === 2 ? "default" : "outline"}
            size="sm"
            onClick={() => setStep(2)}
          >
            <UserCheck className="h-4 w-4" />
            2. Resume & Details
          </Button>
        </div>
      </div>

      {step === 1 ? (
        <div className="grid gap-5 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Welcome to FoundrReach</CardTitle>
              <CardDescription>
                Choose how you want to initialize your candidate background before ranking Indian startup founders.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-5">
                  <p className="text-sm font-semibold text-slate-900">
                    Option A: Upload Resume (Recommended)
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    Parse PDF, DOCX, or TXT locally. Uncertain fields are flagged so you can correct them before saving.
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
                    Option B: Keep / Edit Sample Profile
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    Test the workflow immediately with the pre-loaded Demo Applicant profile or replace fields manually.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    className="mt-4 w-full"
                    onClick={() => router.push("/recommendations")}
                  >
                    <Sparkles className="h-4 w-4" />
                    View {matches.length} Ranked Founders
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Active Profile Snapshot</CardTitle>
              <CardDescription>Currently feeding the AI matcher</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs text-slate-700">
              <div>
                <span className="font-medium text-slate-500">Name:</span>{" "}
                <span className="font-semibold text-slate-900">{profile.fullName}</span>
              </div>
              <div>
                <span className="font-medium text-slate-500">Education:</span>{" "}
                <span>{profile.university || "Not set"}</span>
              </div>
              <div>
                <span className="font-medium text-slate-500">Skills:</span>{" "}
                <span>{profile.skills.slice(0, 6).join(", ") || "None"}</span>
              </div>
              <div className="pt-2 flex items-center gap-1.5 text-emerald-700 font-medium">
                <CheckCircle2 className="h-4 w-4" />
                Ready to edit or re-rank anytime
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        <ProfileEditor
          key={profile.updatedAt}
          initialProfile={profile}
          saveLabel="Save Background & Open AI Matches"
          onSave={async (next) => {
            const ok = await updateProfile(next);
            if (ok) {
              router.push("/recommendations");
            }
            return ok;
          }}
        />
      )}
    </div>
  );
}
