// @vitest-environment node
import { afterEach, describe, expect, it } from "vitest";
import { executeSafeTestSend } from "@/lib/email/test-sender";

const ORIGINAL_ENV = { ...process.env };

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
});

describe("Email Recipient Safety Guardrails", () => {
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

  it("rejects any recipient other than TEST_EMAIL_TO when TEST_EMAIL_TO is set", async () => {
    process.env.TEST_EMAIL_TO = "owner@example.com";
    const res = await executeSafeTestSend({
      to: "other.person@example.com",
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
    }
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
});
