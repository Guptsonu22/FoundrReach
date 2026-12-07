import { NextResponse } from "next/server";
import { DEMO_USER_ID, SAMPLE_DEMO_PROFILE } from "@/data";
import {
  DEMO_SESSION_COOKIE,
  getDemoCookieOptions,
  serializeDemoSessionCookie,
} from "@/lib/auth/session";
import { resetServerDemoStore } from "@/lib/database/demo-store";
import { isSupabaseConfigured } from "@/lib/database/supabase-client";

export async function POST(req?: Request) {
  if (isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Demo mode endpoint is disabled when live Supabase Auth is enabled." },
      { status: 403 }
    );
  }

  let resetStore = false;
  if (req) {
    const body = (await req.json().catch(() => ({}))) as { reset?: boolean };
    resetStore = Boolean(body?.reset);
  }
  if (resetStore) {
    resetServerDemoStore();
  }

  const cookieVal = serializeDemoSessionCookie({
    id: DEMO_USER_ID,
    email: SAMPLE_DEMO_PROFILE.email,
    name: "Demo Applicant",
    createdAt: new Date().toISOString(),
  });

  const response = NextResponse.json({
    user: {
      id: DEMO_USER_ID,
      email: SAMPLE_DEMO_PROFILE.email,
      name: "Demo Applicant",
      mode: "demo",
    },
  });

  response.cookies.set(DEMO_SESSION_COOKIE, cookieVal, getDemoCookieOptions());

  return response;
}
