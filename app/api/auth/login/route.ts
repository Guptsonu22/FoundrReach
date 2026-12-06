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

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid credentials payload" },
        { status: 400 }
      );
    }

    if (isSupabaseConfigured()) {
      const cookieStore = await cookies();
      const supabase = await createServerSupabaseClient(cookieStore);
      if (supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: parsed.data.email,
          password: parsed.data.password,
        });
        if (error) {
          return NextResponse.json({ error: error.message }, { status: 401 });
        }
        return NextResponse.json({
          user: {
            id: data.user.id,
            email: data.user.email,
            name:
              (data.user.user_metadata?.full_name as string | undefined) ||
              parsed.data.email.split("@")[0],
            mode: "supabase",
          },
        });
      }
    }

    // Demo authentication fallback when Supabase is not configured
    const name = parsed.data.email.split("@")[0];
    const cookieVal = serializeDemoSessionCookie({
      id: DEMO_USER_ID,
      email: parsed.data.email,
      name,
      createdAt: new Date().toISOString(),
    });

    const response = NextResponse.json({
      user: {
        id: DEMO_USER_ID,
        email: parsed.data.email,
        name,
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
  } catch {
    return NextResponse.json({ error: "Failed to process login request" }, { status: 500 });
  }
}
