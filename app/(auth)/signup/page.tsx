import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getServerAuthUser } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/database/supabase-client";
import { AuthForm } from "@/features/auth/auth-form";

export const dynamic = "force-dynamic";

export default async function SignupPage() {
  const user = await getServerAuthUser();
  if (user) {
    redirect("/dashboard");
  }

  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F8FAFC]" />}>
      <AuthForm mode="signup" supabaseConfigured={isSupabaseConfigured()} />
    </Suspense>
  );
}
