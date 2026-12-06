import { NextResponse } from "next/server";
import {
  deleteOutreachRecord,
  getOutreachList,
  upsertOutreachRecord,
} from "@/lib/database/repository";
import { outreachUpdateSchema } from "@/lib/validation/schemas";

export async function GET() {
  try {
    const records = await getOutreachList();
    return NextResponse.json({ records });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load outreach records" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = outreachUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid outreach update payload" },
        { status: 400 }
      );
    }

    const record = await upsertOutreachRecord({
      founderId: parsed.data.founderId,
      startupId: parsed.data.startupId,
      status: parsed.data.status,
      notes: parsed.data.notes,
      nextFollowUpDate: parsed.data.nextFollowUpDate,
      activeDraftId: parsed.data.activeDraftId,
    });
    return NextResponse.json({ record });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update outreach record" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const founderId = searchParams.get("founderId")?.trim();
    if (!founderId) {
      return NextResponse.json({ error: "founderId is required" }, { status: 400 });
    }
    await deleteOutreachRecord(founderId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete outreach record" },
      { status: 500 }
    );
  }
}
