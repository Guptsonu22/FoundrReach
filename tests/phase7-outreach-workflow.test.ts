// @vitest-environment node
import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  DELETE as deleteOutreach,
  GET as getOutreach,
  POST as postOutreach,
} from "@/app/api/outreach/route";
import { POST as postDraft } from "@/app/api/email/drafts/route";
import { POST as postSendTest } from "@/app/api/email/send-test/route";
import { resetServerDemoStore } from "@/lib/database/demo-store";
import type { OutreachStatus } from "@/types";

const ORIGINAL_ENV = { ...process.env };

beforeEach(() => {
  process.env = { ...ORIGINAL_ENV };
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  resetServerDemoStore();
});

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
});

afterAll(() => {
  process.env = { ...ORIGINAL_ENV };
  resetServerDemoStore();
});

describe("Phase 7: Outreach Statuses, Timeline Events, Follow-Ups & Email History API", () => {
  it("supports all 7 outreach statuses and tracks distinct note, follow-up, and manual reply timeline events", async () => {
    const founderId = "fnd_soham_ganatra";
    const startupId = "st_composio";

    // 1. Saved
    const saveRes = await postOutreach(
      new Request("http://localhost:3000/api/outreach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ founderId, startupId, status: "Saved" }),
      })
    );
    expect(saveRes.status).toBe(200);
    let rec = (await saveRes.json()).record;
    expect(rec.status).toBe("Saved");
    expect(rec.timeline[0].type).toBe("saved");

    // 2. Save notes without status change logs note_added
    const noteRes = await postOutreach(
      new Request("http://localhost:3000/api/outreach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          founderId,
          startupId,
          status: "Saved",
          notes: "Checked Composio Ashby engineering roles.",
        }),
      })
    );
    rec = (await noteRes.json()).record;
    expect(rec.notes).toBe("Checked Composio Ashby engineering roles.");
    expect(rec.timeline[0].type).toBe("note_added");
    expect(rec.timeline[0].description).toBe("Updated outreach notes");

    // 3. Schedule follow-up date without status change logs exact date event
    const dateRes = await postOutreach(
      new Request("http://localhost:3000/api/outreach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          founderId,
          startupId,
          status: "Saved",
          notes: rec.notes,
          nextFollowUpDate: "2026-12-15",
        }),
      })
    );
    rec = (await dateRes.json()).record;
    expect(rec.nextFollowUpDate).toBe("2026-12-15");
    expect(rec.timeline[0].description).toBe("Scheduled follow-up for 2026-12-15");

    // 4. Draft + Ready for review + Test sent + Follow-up planned + Replied + Archived
    const draftCreate = await postDraft(
      new Request("http://localhost:3000/api/email/drafts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          founderId,
          startupId,
          tone: "Professional",
          subject: "Founding Engineer inquiry at Composio",
          body: "Hi Soham, writing to introduce myself with TypeScript and MCP tooling background.",
          factsUsed: [],
          warnings: [],
          isFallback: false,
          status: "Ready for review",
        }),
      })
    );
    expect(draftCreate.status).toBe(200);

    process.env.TEST_EMAIL_TO = "candidate@example.com";
    delete process.env.SMTP_HOST;
    const testSend = await postSendTest(
      new Request("http://localhost:3000/api/email/send-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: "candidate@example.com",
          subject: "Founding Engineer inquiry at Composio",
          body: "Hi Soham, test email body.",
          founderId,
          founderName: "Soham Ganatra",
          startupName: "Composio",
          simulateOnly: true,
        }),
      })
    );
    expect(testSend.status).toBe(200);

    const remainingStatuses: OutreachStatus[] = [
      "Draft",
      "Ready for review",
      "Test sent",
      "Follow-up planned",
      "Replied",
      "Archived",
    ];
    for (const status of remainingStatuses) {
      const r = await postOutreach(
        new Request("http://localhost:3000/api/outreach", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ founderId, startupId, status }),
        })
      );
      expect(r.status).toBe(200);
      const updated = (await r.json()).record;
      expect(updated.status).toBe(status);
      if (status === "Replied") {
        expect(updated.timeline[0].description).toContain("Manually marked status");
      }
    }

    const listJson = await (await getOutreach()).json();
    expect(listJson.records.length).toBe(1);
    expect(listJson.records[0].timeline.length).toBeGreaterThanOrEqual(8);

    // Invalid status rejected with 400
    const badStatus = await postOutreach(
      new Request("http://localhost:3000/api/outreach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ founderId, startupId, status: "Invalid" }),
      })
    );
    expect(badStatus.status).toBe(400);

    // Delete cleans outreach item
    const delRes = await deleteOutreach(
      new Request(`http://localhost:3000/api/outreach?founderId=${founderId}`, {
        method: "DELETE",
      })
    );
    expect(delRes.status).toBe(200);
    const afterDel = await (await getOutreach()).json();
    expect(afterDel.records).toEqual([]);
  });
});
