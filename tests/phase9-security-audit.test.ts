// @vitest-environment node
import nodemailer from "nodemailer";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as postDemo } from "@/app/api/auth/demo/route";
import { GET as getHealth } from "@/app/api/health/route";
import { GET as getStartups } from "@/app/api/startups/route";
import { POST as postSendTest } from "@/app/api/email/send-test/route";
import { resetServerDemoStore } from "@/lib/database/demo-store";
import { executeSafeTestSend } from "@/lib/email/test-sender";
import {
  customStartupCreateSchema,
  emailResearchSaveSchema,
  projectEntrySchema,
} from "@/lib/validation/schemas";

const ORIGINAL_ENV = { ...process.env };

beforeEach(() => {
  process.env = { ...ORIGINAL_ENV };
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  delete process.env.NEXT_PUBLIC_APP_MODE;
  resetServerDemoStore();
});

afterEach(() => {
  vi.restoreAllMocks();
  process.env = { ...ORIGINAL_ENV };
});

afterAll(() => {
  process.env = { ...ORIGINAL_ENV };
  resetServerDemoStore();
});

describe("Security Hardening Verification", () => {
  it("blocks javascript: and data: URL schemes across all URL schemas", () => {
    for (const unsafeUrl of [
      "javascript:alert(1)",
      "data:text/html,<script>alert(1)</script>",
      "vbscript:msgbox(1)",
    ]) {
      expect(
        emailResearchSaveSchema.safeParse({
          founderId: "fnd_1",
          email: "contact@company.in",
          sourceUrl: unsafeUrl,
          discoveryMethod: "Official Website",
          verificationStatus: "Syntax Valid",
        }).success
      ).toBe(false);

      expect(
        customStartupCreateSchema.safeParse({
          startupName: "SecureTest",
          officialWebsite: unsafeUrl,
          industry: "FinTech",
          headquarters: "Bengaluru, India",
          description: "Valid fintech company description here.",
          stage: "Seed",
          sourceUrl: "https://securetest.in/about",
          founderName: "Aditi Verma",
          founderRole: "Co-Founder",
        }).success
      ).toBe(false);

      expect(
        projectEntrySchema.safeParse({
          name: "Demo Project",
          url: unsafeUrl,
        }).success
      ).toBe(false);
    }
  });

  it("blocks demo session route and unauthenticated startup directory reads in live Supabase mode", async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon-key";

    const demoRes = await postDemo();
    expect(demoRes.status).toBe(403);

    const startupsRes = await getStartups(
      new Request("http://localhost:3000/api/startups")
    );
    expect(startupsRes.status).toBe(401);

    const healthRes = await getHealth();
    expect(healthRes.status).toBe(200);
    const healthJson = await healthRes.json();
    expect(healthJson.authenticated).toBe(false);
    expect(healthJson.emailSafety).toBeUndefined();
    expect(healthJson.embeddings).toBeUndefined();
  });

  it("ignores client-spoofed demoProfileEmail and strips header-injection line breaks on send-test", async () => {
    delete process.env.TEST_EMAIL_TO;
    delete process.env.SMTP_HOST;

    const spoofAttempt = await postSendTest(
      new Request("http://localhost:3000/api/email/send-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: "victim@external.org",
          demoProfileEmail: "victim@external.org",
          subject: "Hello",
          body: "Should be blocked even with spoofed demoProfileEmail",
          founderId: "fnd_soham_ganatra",
          founderName: "Soham Ganatra",
          startupName: "Composio",
          simulateOnly: true,
        }),
      })
    );
    expect(spoofAttempt.status).toBe(403);

    process.env.TEST_EMAIL_TO = "owner@example.com";
    process.env.SMTP_HOST = "smtp.example.com";
    process.env.SMTP_USER = "user@example.com";
    process.env.SMTP_PASS = "secret";

    const sendMailSpy = vi.fn().mockResolvedValue({ messageId: "<safe@example.com>" });
    vi.spyOn(nodemailer, "createTransport").mockReturnValue({
      sendMail: sendMailSpy,
    } as unknown as ReturnType<typeof nodemailer.createTransport>);

    const res = await executeSafeTestSend({
      to: "owner@example.com",
      subject: "Subject line\r\nBcc: attacker@evil.com",
      body: "Valid test email body.",
      founderId: "fnd_soham_ganatra",
      founderName: "Soham Ganatra",
      startupName: "Composio",
      simulateOnly: false,
    });
    expect(res.ok).toBe(true);
    expect(sendMailSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        subject: "[FoundrReach Test Send] Subject line Bcc: attacker@evil.com",
      })
    );
  });
});
