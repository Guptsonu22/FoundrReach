import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { DEMO_SESSION_COOKIE } from "@/lib/auth/session";
import {
  createServerSupabaseClient,
  isSupabaseConfigured,
} from "@/lib/database/supabase-client";

export async function POST() {
  if (isSupabaseConfigured()) {
    const cookieStore = await cookies();
    const supabase = await createServerSupabaseClient(cookieStore);
    if (supabase) {
      await supabase.auth.signOut();
    }
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(DEMO_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
