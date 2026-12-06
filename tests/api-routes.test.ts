// @vitest-environment node
import fs from "node:fs";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { GET as getHealth } from "@/app/api/health/route";
import { GET as getStartups } from "@/app/api/startups/route";
import { POST as postMatch } from "@/app/api/match/route";
import { POST as postGenerateEmail } from "@/app/api/email/generate/route";
import { POST as postVerifyEmail } from "@/app/api/email/verify/route";
import { POST as postSendTest } from "@/app/api/email/send-test/route";
import { POST as postOutreach, DELETE as deleteOutreach } from "@/app/api/outreach/route";
import { POST as postResumeParse } from "@/app/api/resume/parse/route";

afterAll(() => {
  const demoFile = path.join(process.cwd(), ".foundrreach-demo-store.json");
  if (fs.existsSync(demoFile)) {
    fs.unlinkSync(demoFile);
  }
});

describe("API Route Handlers Integration", () => {
  it("GET /api/health returns operational status", async () => {
    const res = await getHealth();
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(typeof json.supabaseConfigured).toBe("boolean");
  });

  it("GET /api/startups filters startups by query and location", async () => {
    const req = new Request("http://localhost:3000/api/startups?q=Sarvam");
    const res = await getStartups(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.startups.length).toBeGreaterThanOrEqual(1);
    expect(json.startups[0].name).toBe("Sarvam AI");
  });

  it("POST /api/match ranks founders cleanly with TF-IDF fallback", async () => {
    const req = new Request("http://localhost:3000/api/match", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enableLocalEmbeddings: false }),
    });
    const res = await postMatch(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.matches.length).toBeGreaterThan(20);
    expect(json.engineUsed).toBe("tfidf-cosine-fallback");
  });

  it("POST /api/email/generate produces a grounded draft", async () => {
    const req = new Request("http://localhost:3000/api/email/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ founderId: "fnd_soham_ganatra", tone: "Direct" }),
    });
    const res = await postGenerateEmail(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.generated.subject).toContain("Composio");
    expect(json.generated.factsUsed.length).toBeGreaterThan(0);
  });

  it("POST /api/email/verify checks syntax and flags disposable domains", async () => {
    const req = new Request("http://localhost:3000/api/email/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "test@mailinator.com", skipDns: true }),
    });
    const res = await postVerifyEmail(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.verification.status).toBe("Risky");
    expect(json.verification.isDisposableDomain).toBe(true);
  });

  it("POST /api/email/send-test blocks sending to directory founder emails with 403", async () => {
    const req = new Request("http://localhost:3000/api/email/send-test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        to: "join@pixxel.space",
        subject: "Inquiry",
        body: "Hello Awais",
        founderId: "fnd_awais_ahmed",
        founderName: "Awais Ahmed",
        startupName: "Pixxel",
        simulateOnly: true,
      }),
    });
    const res = await postSendTest(req);
    expect(res.status).toBe(403);
  });

  it("POST /api/resume/parse extracts text from valid TXT and rejects bad file types", async () => {
    const goodForm = new FormData();
    const txtContent =
      "Priya Nair\npriya@example.com\nIIT Delhi 2025\nSkills: TypeScript, React, Python, PostgreSQL\nExperience:\nIntern at Razorpay";
    goodForm.append("file", new File([txtContent], "priya_resume.txt", { type: "text/plain" }));
    const goodReq = new Request("http://localhost:3000/api/resume/parse", {
      method: "POST",
      body: goodForm,
    });
    const goodRes = await postResumeParse(goodReq);
    expect(goodRes.status).toBe(200);
    const goodJson = await goodRes.json();
    expect(goodJson.parsed.email.value).toBe("priya@example.com");
    expect(goodJson.parsed.skills.value).toContain("TypeScript");

    const badForm = new FormData();
    badForm.append("file", new File(["bad"], "script.js", { type: "application/javascript" }));
    const badReq = new Request("http://localhost:3000/api/resume/parse", {
      method: "POST",
      body: badForm,
    });
    const badRes = await postResumeParse(badReq);
    expect(badRes.status).toBe(400);
  });

  it("POST and DELETE /api/outreach support real outreach CRUD lifecycle", async () => {
    const createReq = new Request("http://localhost:3000/api/outreach", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        founderId: "fnd_soham_ganatra",
        startupId: "st_composio",
        status: "Follow-up planned",
        notes: "Reviewed Composio SDK docs",
      }),
    });
    const createRes = await postOutreach(createReq);
    expect(createRes.status).toBe(200);
    const created = await createRes.json();
    expect(created.record.status).toBe("Follow-up planned");

    const delReq = new Request(
      "http://localhost:3000/api/outreach?founderId=fnd_soham_ganatra",
      { method: "DELETE" }
    );
    const delRes = await deleteOutreach(delReq);
    expect(delRes.status).toBe(200);
  });
});
