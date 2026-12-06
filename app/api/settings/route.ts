import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthInLiveMode } from "@/lib/auth/session";
import {
  getUserSettingsRecord,
  saveUserSettingsRecord,
} from "@/lib/database/repository";
import { matchingWeightsSchema } from "@/lib/validation/schemas";

const settingsPatchSchema = z.object({
  matchingWeights: matchingWeightsSchema.optional(),
  defaultEmailTone: z.enum(["Professional", "Friendly", "Direct"]).optional(),
  preferredWordTarget: z.number().min(60).max(220).optional(),
  enableLocalEmbeddings: z.boolean().optional(),
});

export async function GET() {
  const unauth = await requireAuthInLiveMode();
  if (unauth) return unauth;
  try {
    const settings = await getUserSettingsRecord();
    return NextResponse.json({ settings });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load settings" },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  const unauth = await requireAuthInLiveMode();
  if (unauth) return unauth;
  try {
    const body = await req.json();
    const parsed = settingsPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid settings payload" },
        { status: 400 }
      );
    }

    const settings = await saveUserSettingsRecord(parsed.data);
    return NextResponse.json({ settings });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save settings" },
      { status: 500 }
    );
  }
}
