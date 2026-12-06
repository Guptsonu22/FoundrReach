import { NextResponse } from "next/server";
import { requireAuthInLiveMode } from "@/lib/auth/session";
import { verifyEmailAddress } from "@/lib/email/verifier";
import { emailVerifySchema } from "@/lib/validation/schemas";

export async function POST(req: Request) {
  const unauth = await requireAuthInLiveMode();
  if (unauth) return unauth;
  try {
    const body = await req.json();
    const parsed = emailVerifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid email payload" },
        { status: 400 }
      );
    }

    const verification = await verifyEmailAddress(parsed.data.email, {
      skipDns: parsed.data.skipDns,
    });
    return NextResponse.json({ verification });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to verify email" },
      { status: 500 }
    );
  }
}
