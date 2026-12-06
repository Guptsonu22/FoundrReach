// @vitest-environment node
import nodemailer from "nodemailer";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  GET as getSendTest,
  POST as postSendTest,
} from "@/app/api/email/send-test/route";
import { POST as postGenerateEmail } from "@/app/api/email/generate/route";
import { POST as postVerifyEmail } from "@/app/api/email/verify/route";
import { SEED_FOUNDERS, SEED_STARTUPS } from "@/data";
import { resetServerDemoStore } from "@/lib/database/demo-store";
import { executeSafeTestSend } from "@/lib/email/test-sender";
import type { FounderRecord, StartupRecord } from "@/types";

const ORIGINAL_ENV = { ...process.env };

beforeEach(() => {
  process.env = { ...ORIGINAL_ENV };
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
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

describe("Email Recipient Safety Guardrails (Phase 6)", () => {
  it("always rejects public startup/founder directory emails even if TEST_EMAIL_TO matches", async () => {
    process.env.TEST_EMAIL_TO = "support@composio.dev";
    const res = await executeSafeTestSend({
      to: "support@composio.dev",
      subject: "Test",
      body: "Body text",
      founderId: "fnd_soham_ganatra",
      founderName: "Soham Ganatra",
      startupName: "Composio",
      simulateOnly: true,
    });

    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.statusCode).toBe(403);
      expect(res.error).toContain("Safety block");
    }
  });

  it("blocks dynamically researched or custom startup/founder emails passed from active directory", async () => {
    process.env.TEST_EMAIL_TO = "researched.founder@startup.in";

    const customFounder: FounderRecord = {
      ...SEED_FOUNDERS[0],
      id: "fnd_custom_researched",
      publicEmail: "researched.founder@startup.in",
      emailAvailability: "User Researched",
    };
    const customStartup: StartupRecord = {
      ...SEED_STARTUPS[0],
      id: "st_custom_researched",
      publicContactEmail: "hello@customstartup.in",
    };

    const resFounder = await executeSafeTestSend({
      to: "researched.founder@startup.in",
      subject: "Test",
      body: "Body text",
      founderId: customFounder.id,
      founderName: customFounder.fullName,
      startupName: customStartup.name,
      simulateOnly: true,
      directoryFounders: [customFounder],
      directoryStartups: [customStartup],
    });
    expect(resFounder.ok).toBe(false);
    if (!resFounder.ok) expect(resFounder.statusCode).toBe(403);

    process.env.TEST_EMAIL_TO = "hello@customstartup.in";
    const resStartup = await executeSafeTestSend({
      to: "hello@customstartup.in",
      subject: "Test",
      body: "Body text",
      founderId: customFounder.id,
      founderName: customFounder.fullName,
      startupName: customStartup.name,
      simulateOnly: true,
      directoryFounders: [customFounder],
      directoryStartups: [customStartup],
    });
    expect(resStartup.ok).toBe(false);
    if (!resStartup.ok) expect(resStartup.statusCode).toBe(403);
  });

  it("rejects any recipient other than TEST_EMAIL_TO in both simulated and SMTP modes", async () => {
    process.env.TEST_EMAIL_TO = "owner@example.com";
    process.env.SMTP_HOST = "smtp.example.com";
    process.env.SMTP_USER = "user@example.com";
    process.env.SMTP_PASS = "secret";

    const sendMailSpy = vi.fn();
    vi.spyOn(nodemailer, "createTransport").mockReturnValue({
      sendMail: sendMailSpy,
    } as unknown as ReturnType<typeof nodemailer.createTransport>);

    const res = await executeSafeTestSend({
      to: "other.person@example.com",
      subject: "Test",
      body: "Body text",
      founderId: "fnd_soham_ganatra",
      founderName: "Soham Ganatra",
      startupName: "Composio",
      simulateOnly: false,
    });

    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.statusCode).toBe(403);
      expect(res.error).toContain("TEST_EMAIL_TO");
    }
    expect(sendMailSpy).not.toHaveBeenCalled();
  });

  it("rejects real sending when TEST_EMAIL_TO is unset", async () => {
    delete process.env.TEST_EMAIL_TO;
    delete process.env.SMTP_HOST;
    const res = await executeSafeTestSend({
      to: "owner@example.com",
      subject: "Test",
      body: "Body text",
      founderId: "fnd_soham_ganatra",
      founderName: "Soham Ganatra",
      startupName: "Composio",
      simulateOnly: false,
    });

    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.statusCode).toBe(403);
    }
  });

  it("rejects invalid email syntax with 400", async () => {
    process.env.TEST_EMAIL_TO = "owner@example.com";
    const res = await executeSafeTestSend({
      to: "not-a-valid-email",
      subject: "Test",
      body: "Body text",
      founderId: "fnd_soham_ganatra",
      founderName: "Soham Ganatra",
      startupName: "Composio",
      simulateOnly: true,
    });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.statusCode).toBe(400);
  });

  it("sends via Nodemailer strictly to TEST_EMAIL_TO when SMTP and allowlist are configured", async () => {
    process.env.TEST_EMAIL_TO = "owner@example.com";
    process.env.SMTP_HOST = "smtp.example.com";
    process.env.SMTP_PORT = "587";
    process.env.SMTP_USER = "sender@example.com";
    process.env.SMTP_PASS = "pass123";

    const sendMailSpy = vi.fn().mockResolvedValue({ messageId: "<msg-123@example.com>" });
    vi.spyOn(nodemailer, "createTransport").mockReturnValue({
      sendMail: sendMailSpy,
    } as unknown as ReturnType<typeof nodemailer.createTransport>);

    const res = await executeSafeTestSend({
      to: "OWNER@example.com",
      subject: "Engineering inquiry",
      body: "Hello test body",
      founderId: "fnd_soham_ganatra",
      founderName: "Soham Ganatra",
      startupName: "Composio",
      simulateOnly: false,
    });

    expect(res.ok).toBe(true);
    expect(sendMailSpy).toHaveBeenCalledTimes(1);
    expect(sendMailSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "owner@example.com",
        subject: "[FoundrReach Test Send] Engineering inquiry",
      })
    );
    if (res.ok) {
      expect(res.item.deliveryMode).toBe("smtp");
      expect(res.item.status).toBe("Sent (Test SMTP)");
      expect(res.item.messageId).toBe("<msg-123@example.com>");
    }
  });

  it("logs safely to Simulated Outbox when SMTP is unset and recipient matches TEST_EMAIL_TO", async () => {
    process.env.TEST_EMAIL_TO = "candidate@example.com";
    delete process.env.SMTP_HOST;

    const res = await executeSafeTestSend({
      to: "candidate@example.com",
      subject: "Engineering inquiry",
      body: "Hello test body",
      founderId: "fnd_soham_ganatra",
      founderName: "Soham Ganatra",
      startupName: "Composio",
      simulateOnly: true,
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.item.deliveryMode).toBe("simulated");
      expect(res.item.status).toBe("Simulated (Demo Outbox)");
      expect(res.item.to).toBe("candidate@example.com");
    }
  });

  it("enforces server recipient restrictions on /api/email/send-test and 401 auth in live Supabase mode", async () => {
    process.env.TEST_EMAIL_TO = "allowed.user@example.com";
    delete process.env.SMTP_HOST;

    const blockedApi = await postSendTest(
      new Request("http://localhost:3000/api/email/send-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: "unauthorized@example.com",
          subject: "Hello",
          body: "Should be blocked",
          founderId: "fnd_soham_ganatra",
          founderName: "Soham Ganatra",
          startupName: "Composio",
          simulateOnly: true,
        }),
      })
    );
    expect(blockedApi.status).toBe(403);

    const allowedApi = await postSendTest(
      new Request("http://localhost:3000/api/email/send-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: "allowed.user@example.com",
          subject: "Hello",
          body: "Allowed simulated send",
          founderId: "fnd_soham_ganatra",
          founderName: "Soham Ganatra",
          startupName: "Composio",
          simulateOnly: true,
        }),
      })
    );
    expect(allowedApi.status).toBe(200);
    const outboxListRes = await getSendTest();
    const outboxJson = await outboxListRes.json();
    expect(outboxJson.outbox.length).toBe(1);
    expect(outboxJson.outbox[0].status).toBe("Simulated (Demo Outbox)");

    // Live-mode 401 checks
    delete process.env.NEXT_PUBLIC_APP_MODE;
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "test-anon-key";

    const unauthSend = await postSendTest(
      new Request("http://localhost:3000/api/email/send-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      })
    );
    expect(unauthSend.status).toBe(401);

    const unauthGen = await postGenerateEmail(
      new Request("http://localhost:3000/api/email/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      })
    );
    expect(unauthGen.status).toBe(401);

    const unauthVerify = await postVerifyEmail(
      new Request("http://localhost:3000/api/email/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      })
    );
    expect(unauthVerify.status).toBe(401);
  });
});
