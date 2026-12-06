import { NextResponse } from "next/server";
import { requireAuthInLiveMode } from "@/lib/auth/session";
import {
  getDirectoryData,
  saveEmailResearchOverride,
  upsertOutreachRecord,
} from "@/lib/database/repository";
import { emailResearchSaveSchema } from "@/lib/validation/schemas";

export async function POST(req: Request) {
  try {
    const unauth = await requireAuthInLiveMode();
    if (unauth) return unauth;

    const body = await req.json();
    const parsed = emailResearchSaveSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid email research payload" },
        { status: 400 }
      );
    }

    const { founders } = await getDirectoryData();
    const founder = founders.find((f) => f.id === parsed.data.founderId);
    if (!founder) {
      return NextResponse.json({ error: "Founder not found" }, { status: 404 });
    }

    const override = await saveEmailResearchOverride({
      founderId: parsed.data.founderId,
      email: parsed.data.email.toLowerCase(),
      sourceUrl: parsed.data.sourceUrl,
      discoveryMethod: parsed.data.discoveryMethod,
      verificationStatus: parsed.data.verificationStatus,
      mxRecordsSummary: parsed.data.mxRecordsSummary ?? null,
      updatedAt: new Date().toISOString(),
    });

    await upsertOutreachRecord({
      founderId: founder.id,
      startupId: founder.startupId,
      status: "Saved",
      eventType: "email_researched",
      eventDescription: `Recorded verified contact ${override.email} (${override.verificationStatus}) from ${override.discoveryMethod}`,
    });

    return NextResponse.json({ override });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save email research" },
      { status: 500 }
    );
  }
}
