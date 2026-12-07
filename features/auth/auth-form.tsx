"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/layout/brand-logo";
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
import { Badge } from "@/components/ui/badge";
import { DemoLaunchButton } from "@/features/auth/demo-launch-button";
import { useToast } from "@/components/ui/toast";

function sanitizeNextPath(raw: string | null): string {
  if (!raw) return "/dashboard";
  const trimmed = raw.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\") ||
    trimmed.includes("://")
  ) {
    return "/dashboard";
  }
  return trimmed;
}

export function AuthForm({
  mode,
  supabaseConfigured,
}: {
  mode: "login" | "signup";
  supabaseConfigured: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const nextPath = sanitizeNextPath(searchParams.get("next"));

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setSubmitting(true);

    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/signup";
      const payload =
        mode === "login" ? { email, password } : { fullName, email, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.error || "Authentication failed");
        return;
      }

      if (data.requiresEmailConfirmation) {
        setInfoMsg(
          "Account created. Please verify your email address from your inbox before signing in."
        );
        return;
      }

      toast({
        type: "success",
        title: mode === "login" ? "Signed in" : "Account created",
        description: "Redirecting to your FoundrReach workspace.",
      });
      router.push(mode === "signup" ? "/onboarding" : nextPath);
      router.refresh();
    } catch {
      setErrorMsg("Network error while contacting authentication service.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#F8FAFC] px-4 py-12">
      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="text-center">
          <Link href="/" className="inline-flex rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <BrandLogo size="lg" />
          </Link>
          <p className="mt-2 text-sm text-slate-600">
            Discover founders. Build connections. Get opportunities.
          </p>
        </div>

        <Card className="shadow-soft">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-xl">
                {mode === "login" ? "Sign in to workspace" : "Create your profile account"}
              </CardTitle>
              <Badge variant={supabaseConfigured ? "success" : "warning"}>
                {supabaseConfigured ? "Supabase Auth" : "Demo Auth"}
              </Badge>
            </div>
            <CardDescription>
              {supabaseConfigured
                ? "Sign in with your Supabase account."
                : "Running in local Demo Mode without Supabase keys. Use any email or launch instant Demo Access."}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5">
            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "signup" && (
                <div className="space-y-1.5">
                  <Label htmlFor="fullName">Full name</Label>
                  <Input
                    id="fullName"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Priya Nair"
                    required
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="email">Email address</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  minLength={6}
                  required
                />
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
                >
                  {errorMsg}
                </div>
              )}

              {infoMsg && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                  {infoMsg}
                </div>
              )}

              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {mode === "login" ? "Sign in" : "Create account & continue"}
              </Button>
            </form>

            {!supabaseConfigured && (
              <>
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t border-slate-200" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-white px-2 text-slate-500">
                      Instant Evaluation Access
                    </span>
                  </div>
                </div>

                <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 space-y-3">
                  <div className="flex items-start gap-2.5 text-xs text-blue-900">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
                    <span>
                      Explore the full matching engine, resume parser, email studio,
                      and Indian startup pool immediately without creating credentials.
                    </span>
                  </div>
                  <DemoLaunchButton
                    variant="outline"
                    className="w-full bg-white"
                    label="Continue in Demo Mode"
                    redirectTo={nextPath}
                  />
                </div>
              </>
            )}

            <p className="text-center text-xs text-slate-600">
              {mode === "login" ? (
                <>
                  Need an account?{" "}
                  <Link href="/signup" className="font-semibold text-primary hover:underline">
                    Create account
                  </Link>
                </>
              ) : (
                <>
                  Already have an account?{" "}
                  <Link href="/login" className="font-semibold text-primary hover:underline">
                    Sign in
                  </Link>
                </>
              )}
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
