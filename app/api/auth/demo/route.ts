import { NextResponse } from "next/server";
import { DEMO_USER_ID, SAMPLE_DEMO_PROFILE } from "@/data";
import {
  DEMO_SESSION_COOKIE,
  serializeDemoSessionCookie,
} from "@/lib/auth/session";

export async function POST() {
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

  response.cookies.set(DEMO_SESSION_COOKIE, cookieVal, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  return response;
}
