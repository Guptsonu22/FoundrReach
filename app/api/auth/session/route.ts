import { NextResponse } from "next/server";
import { getServerAuthUser } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/database/supabase-client";

export async function GET() {
  const user = await getServerAuthUser();
  return NextResponse.json({
    user,
    supabaseConfigured: isSupabaseConfigured(),
  });
}
