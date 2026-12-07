import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { DEMO_USER_ID } from "@/data";
import {
  createServerSupabaseClient,
  isSupabaseConfigured,
} from "@/lib/database/supabase-client";
import type { AuthUser } from "@/types";

export const DEMO_SESSION_COOKIE = "foundrreach_demo_session";

interface DemoSessionPayload {
  id: string;
  email: string;
  name: string;
  createdAt: string;
}

export async function safeGetCookies() {
  try {
    return await cookies();
  } catch {
    return null;
  }
}

export async function getServerAuthUser(): Promise<AuthUser | null> {
  const cookieStore = await safeGetCookies();
  if (!cookieStore) return null;

  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient(cookieStore);
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        return {
          id: user.id,
          email: user.email || "",
          name:
            (user.user_metadata?.full_name as string | undefined) ||
            user.email?.split("@")[0] ||
            "FoundrReach User",
          mode: "supabase",
          createdAt: user.created_at,
        };
      }
    }
    // Never fall back to demo cookies while live Supabase Auth is active
    return null;
  }

  const demoRaw = cookieStore.get(DEMO_SESSION_COOKIE)?.value;
  if (!demoRaw) return null;

  try {
    const parsed = JSON.parse(decodeURIComponent(demoRaw)) as DemoSessionPayload;
    if (parsed && parsed.email) {
      return {
        id: parsed.id || DEMO_USER_ID,
        email: parsed.email,
        name: parsed.name || "Demo Applicant",
        mode: "demo",
        createdAt: parsed.createdAt || new Date().toISOString(),
      };
    }
  } catch {
    // Ignore malformed cookie
  }

  return null;
}

export function serializeDemoSessionCookie(payload: DemoSessionPayload): string {
  return encodeURIComponent(JSON.stringify(payload));
}

export function getDemoCookieOptions(maxAge = 60 * 60 * 24 * 7) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}

export async function requireAuthInLiveMode(): Promise<NextResponse | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }
  const user = await getServerAuthUser();
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required" },
      { status: 401 }
    );
  }
  return null;
}
