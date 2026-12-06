import { NextResponse } from "next/server";
import {
  getDirectoryData,
  getUserProfileRecord,
  getUserSettingsRecord,
} from "@/lib/database/repository";
import { rankFoundersForProfile } from "@/lib/scoring/matcher";
import { matchRequestSchema } from "@/lib/validation/schemas";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const parsed = matchRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid match request" },
        { status: 400 }
      );
    }

    const [{ profile: storedProfile }, settings, { startups, founders, mode }] =
      await Promise.all([
        getUserProfileRecord(),
        getUserSettingsRecord(),
        getDirectoryData(),
      ]);

    const activeProfile = parsed.data.profile
      ? { ...storedProfile, ...parsed.data.profile }
      : storedProfile;

    const weights = parsed.data.weights ?? settings.matchingWeights;
    const enableLocalEmbeddings =
      parsed.data.enableLocalEmbeddings ?? settings.enableLocalEmbeddings;

    const result = await rankFoundersForProfile(activeProfile, founders, startups, {
      weights,
      enableLocalEmbeddings,
    });

    return NextResponse.json({
      matches: result.matches,
      engineUsed: result.engineUsed,
      totalFounders: founders.length,
      mode,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to run matching engine" },
      { status: 500 }
    );
  }
}
