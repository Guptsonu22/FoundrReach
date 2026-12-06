"use client";

import React from "react";
import { CheckCircle2, Circle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { computeProfileCompletion } from "@/lib/validation/profile-completion";
import type { UserProfile } from "@/types";

export function ProfileCompletionCard({ profile }: { profile: UserProfile }) {
  const summary = computeProfileCompletion(profile);

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base">Profile Completion</CardTitle>
            <CardDescription>
              {summary.completedCount} of {summary.totalCount} background sections completed
            </CardDescription>
          </div>
          <Badge
            variant={
              summary.percentage >= 85
                ? "success"
                : summary.percentage >= 50
                ? "blue"
                : "warning"
            }
          >
            {summary.percentage}%
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div
          className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
          role="progressbar"
          aria-valuenow={summary.percentage}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Profile completion percentage"
        >
          <div
            className="h-full rounded-full bg-primary transition-all duration-300"
            style={{ width: `${summary.percentage}%` }}
          />
        </div>

        <ul className="grid gap-1.5 text-xs sm:grid-cols-2">
          {summary.items.map((item) => (
            <li
              key={item.key}
              className="flex items-center gap-2 text-slate-700"
            >
              {item.completed ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
              ) : (
                <Circle className="h-3.5 w-3.5 shrink-0 text-slate-300" />
              )}
              <span className={item.completed ? "text-slate-900" : "text-slate-500"}>
                {item.label}
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
