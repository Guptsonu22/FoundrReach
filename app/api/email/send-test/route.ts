import { NextResponse } from "next/server";
import { requireAuthInLiveMode } from "@/lib/auth/session";
import {
  appendOutboxRecord,
  getDirectoryData,
  getOutboxList,
  getUserProfileRecord,
  upsertOutreachRecord,
} from "@/lib/database/repository";
import {
  executeSafeTestSend,
  getEmailSafetyConfig,
} from "@/lib/email/test-sender";
import { sendTestEmailSchema } from "@/lib/validation/schemas";

export async function GET() {
  const unauth = await requireAuthInLiveMode();
  if (unauth) return unauth;
  try {
    const [outbox, safety] = await Promise.all([
      getOutboxList(),
      Promise.resolve(getEmailSafetyConfig()),
    ]);
    return NextResponse.json({ outbox, safety });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load outbox" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const unauth = await requireAuthInLiveMode();
  if (unauth) return unauth;
  try {
    const body = await req.json();
    const parsed = sendTestEmailSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid test-send request" },
        { status: 400 }
      );
    }

    const [{ profile }, { founders, startups }] = await Promise.all([
      getUserProfileRecord(),
      getDirectoryData(),
    ]);

    const founder = founders.find((f) => f.id === parsed.data.founderId);
    const result = await executeSafeTestSend({
      ...parsed.data,
      demoProfileEmail: parsed.data.demoProfileEmail ?? profile.email,
      directoryFounders: founders,
      directoryStartups: startups,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.statusCode });
    }

    await appendOutboxRecord(result.item);

    if (founder) {
      await upsertOutreachRecord({
        founderId: founder.id,
        startupId: founder.startupId,
        status: "Test sent",
        activeDraftId: parsed.data.draftId ?? null,
        eventType: "test_sent",
        eventDescription: `${result.item.status} to ${result.item.to}`,
      });
    }

    return NextResponse.json({ item: result.item });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to process test send" },
      { status: 500 }
    );
  }
}
