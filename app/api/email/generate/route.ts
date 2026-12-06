import { NextResponse } from "next/server";
import { requireAuthInLiveMode } from "@/lib/auth/session";
import { generateGroundedColdEmail } from "@/lib/ai/email-generator";
import {
  getDirectoryData,
  getUserProfileRecord,
  getUserSettingsRecord,
} from "@/lib/database/repository";
import { rankFoundersForProfile } from "@/lib/scoring/matcher";
import { emailGenerateSchema } from "@/lib/validation/schemas";

export async function POST(req: Request) {
  const unauth = await requireAuthInLiveMode();
  if (unauth) return unauth;
  try {
    const body = await req.json();
    const parsed = emailGenerateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid email generation request" },
        { status: 400 }
      );
    }

    const [{ profile: storedProfile }, settings, { startups, founders }] =
      await Promise.all([
        getUserProfileRecord(),
        getUserSettingsRecord(),
        getDirectoryData(),
      ]);

    const founder = founders.find((f) => f.id === parsed.data.founderId);
    if (!founder) {
      return NextResponse.json({ error: "Founder not found" }, { status: 404 });
    }
    const startup = startups.find((s) => s.id === founder.startupId);
    if (!startup) {
      return NextResponse.json({ error: "Startup not found" }, { status: 404 });
    }

    const activeProfile = parsed.data.profile
      ? { ...storedProfile, ...parsed.data.profile }
      : storedProfile;

    const { matches } = await rankFoundersForProfile(activeProfile, [founder], [startup], {
      weights: settings.matchingWeights,
      enableLocalEmbeddings: false,
    });

    const draftPayload = generateGroundedColdEmail({
      profile: activeProfile,
      founder,
      startup,
      match: matches[0] ?? null,
      tone: parsed.data.tone,
      preferredWordTarget: parsed.data.preferredWordTarget ?? settings.preferredWordTarget,
    });

    return NextResponse.json({
      generated: draftPayload,
      founder,
      startup,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to generate email" },
      { status: 500 }
    );
  }
}
