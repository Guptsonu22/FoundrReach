"use client";

import { AlertCircle, RefreshCw } from "lucide-react";
import { useFoundrReach } from "@/hooks/use-foundrreach";
import { ProfileCompletionCard } from "@/features/profile/profile-completion-card";
import { ProfileEditor } from "@/features/profile/profile-editor";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function ProfilePage() {
  const { loading, error, profile, updateProfile, refreshAll } = useFoundrReach();

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-9 w-56" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <div className="grid gap-6 lg:grid-cols-12">
          <Skeleton className="h-96 lg:col-span-8" />
          <Skeleton className="h-72 lg:col-span-4" />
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
            Unable to load candidate profile
          </CardTitle>
          <CardDescription className="text-red-800">{error}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button type="button" variant="outline" onClick={() => void refreshAll()}>
            <RefreshCw className="h-4 w-4" />
            Retry loading profile
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Your Candidate Profile
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Keep your verified background accurate. Saving automatically updates AI founder match scores.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-8">
          <ProfileEditor key={profile.updatedAt} initialProfile={profile} onSave={updateProfile} />
        </div>
        <div className="lg:col-span-4 lg:sticky lg:top-24">
          <ProfileCompletionCard profile={profile} />
        </div>
      </div>
    </div>
  );
}
