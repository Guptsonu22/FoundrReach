import { NextResponse } from "next/server";
import { getEmbeddingEngineStatus } from "@/lib/ai/embeddings";
import { getServerAuthUser } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/database/supabase-client";
import { getEmailSafetyConfig } from "@/lib/email/test-sender";

export async function GET() {
  const user = await getServerAuthUser();
  return NextResponse.json({
    ok: true,
    supabaseConfigured: isSupabaseConfigured(),
    activeMode: user?.mode ?? (isSupabaseConfigured() ? "supabase" : "demo"),
    authenticated: Boolean(user),
    emailSafety: getEmailSafetyConfig(),
    embeddings: getEmbeddingEngineStatus(),
    timestamp: new Date().toISOString(),
  });
}
