"use client";

import { AlertCircle, RefreshCw } from "lucide-react";
import { useFoundrReach } from "@/hooks/use-foundrreach";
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
        <Skeleton className="h-40 w-full" />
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

      <ProfileEditor key={profile.updatedAt} initialProfile={profile} onSave={updateProfile} />
    </div>
  );
}
