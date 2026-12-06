"use client";

import { useFoundrReach } from "@/hooks/use-foundrreach";
import { ProfileEditor } from "@/features/profile/profile-editor";
import { Skeleton } from "@/components/ui/skeleton";

export default function ProfilePage() {
  const { loading, profile, updateProfile } = useFoundrReach();

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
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
