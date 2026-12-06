import { NextResponse } from "next/server";
import { requireAuthInLiveMode } from "@/lib/auth/session";
import {
  deleteDraftRecord,
  getDraftsList,
  saveDraftRecord,
  upsertOutreachRecord,
} from "@/lib/database/repository";
import { countWords, createId } from "@/lib/utils";
import { emailDraftSaveSchema } from "@/lib/validation/schemas";
import type { EmailDraft } from "@/types";

export async function GET() {
  const unauth = await requireAuthInLiveMode();
  if (unauth) return unauth;
  try {
    const drafts = await getDraftsList();
    return NextResponse.json({ drafts });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load drafts" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const unauth = await requireAuthInLiveMode();
  if (unauth) return unauth;
  try {
    const body = await req.json();
    const parsed = emailDraftSaveSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid email draft payload" },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const isUpdate = Boolean(parsed.data.id);
    const draft: EmailDraft = {
      id: parsed.data.id || createId("draft"),
      founderId: parsed.data.founderId,
      startupId: parsed.data.startupId,
      tone: parsed.data.tone,
      subject: parsed.data.subject,
      body: parsed.data.body,
      wordCount: countWords(parsed.data.body),
      factsUsed: parsed.data.factsUsed,
      warnings: parsed.data.warnings,
      isFallback: parsed.data.isFallback,
      status: parsed.data.status,
      createdAt: now,
      updatedAt: now,
    };

    const saved = await saveDraftRecord(draft);
    await upsertOutreachRecord({
      founderId: draft.founderId,
      startupId: draft.startupId,
      status: draft.status === "Ready for review" ? "Ready for review" : "Draft",
      activeDraftId: saved.id,
      eventType: isUpdate ? "draft_updated" : "draft_created",
      eventDescription: `${isUpdate ? "Updated" : "Saved"} ${draft.tone.toLowerCase()} email draft (${draft.wordCount} words)`,
    });

    return NextResponse.json({ draft: saved });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save draft" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  const unauth = await requireAuthInLiveMode();
  if (unauth) return unauth;
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id")?.trim();
    if (!id) {
      return NextResponse.json({ error: "Draft id is required" }, { status: 400 });
    }
    await deleteDraftRecord(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete draft" },
      { status: 500 }
    );
  }
}
