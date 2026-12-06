import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { DEMO_USER_ID } from "@/data";
import {
  DEMO_SESSION_COOKIE,
  serializeDemoSessionCookie,
} from "@/lib/auth/session";
import {
  createServerSupabaseClient,
  isSupabaseConfigured,
} from "@/lib/database/supabase-client";
import { saveUserProfileRecord } from "@/lib/database/repository";

const signupSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters").max(120),
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = signupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid signup payload" },
        { status: 400 }
      );
    }

    if (isSupabaseConfigured()) {
      const cookieStore = await cookies();
      const supabase = await createServerSupabaseClient(cookieStore);
      if (supabase) {
        const { data, error } = await supabase.auth.signUp({
          email: parsed.data.email,
          password: parsed.data.password,
          options: {
            data: { full_name: parsed.data.fullName },
          },
        });
        if (error) {
          return NextResponse.json({ error: error.message }, { status: 400 });
        }
        return NextResponse.json({
          user: data.user
            ? {
                id: data.user.id,
                email: data.user.email,
                name: parsed.data.fullName,
                mode: "supabase",
              }
            : null,
          requiresEmailConfirmation: !data.session,
        });
      }
    }

    // Demo signup fallback: initializes demo profile with user's chosen name & email
    await saveUserProfileRecord({
      fullName: parsed.data.fullName,
      email: parsed.data.email,
    });

    const cookieVal = serializeDemoSessionCookie({
      id: DEMO_USER_ID,
      email: parsed.data.email,
      name: parsed.data.fullName,
      createdAt: new Date().toISOString(),
    });

    const response = NextResponse.json({
      user: {
        id: DEMO_USER_ID,
        email: parsed.data.email,
        name: parsed.data.fullName,
        mode: "demo",
      },
      requiresEmailConfirmation: false,
    });
    response.cookies.set(DEMO_SESSION_COOKIE, cookieVal, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return response;
  } catch {
    return NextResponse.json({ error: "Failed to create account" }, { status: 500 });
  }
}
