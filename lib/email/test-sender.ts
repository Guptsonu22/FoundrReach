import nodemailer from "nodemailer";
import { SEED_FOUNDERS, SEED_STARTUPS } from "@/data";
import { validateEmailSyntax } from "@/lib/email/verifier";
import type {
  EmailSafetyConfig,
  FounderRecord,
  StartupRecord,
  TestEmailOutboxItem,
} from "@/types";
import { createId, maskEmail } from "@/lib/utils";

export interface SendTestEmailInput {
  to: string;
  subject: string;
  body: string;
  founderId: string;
  founderName: string;
  startupName: string;
  draftId?: string | null;
  demoProfileEmail?: string | null;
  simulateOnly?: boolean;
  directoryFounders?: FounderRecord[];
  directoryStartups?: StartupRecord[];
}

export type SendTestEmailResponse =
  | { ok: true; item: TestEmailOutboxItem }
  | { ok: false; statusCode: number; error: string };

function getProtectedDirectoryEmails(
  extraFounders?: FounderRecord[],
  extraStartups?: StartupRecord[]
): Set<string> {
  const emails = new Set<string>();
  for (const founder of [...SEED_FOUNDERS, ...(extraFounders ?? [])]) {
    if (founder.publicEmail) emails.add(founder.publicEmail.trim().toLowerCase());
  }
  for (const startup of [...SEED_STARTUPS, ...(extraStartups ?? [])]) {
    if (startup.publicContactEmail) {
      emails.add(startup.publicContactEmail.trim().toLowerCase());
    }
  }
  return emails;
}

export function getEmailSafetyConfig(): EmailSafetyConfig {
  const smtpConfigured = Boolean(
    process.env.SMTP_HOST &&
      process.env.SMTP_USER &&
      process.env.SMTP_PASS
  );
  const testEmailTo = process.env.TEST_EMAIL_TO?.trim() || "";
  return {
    smtpConfigured,
    testEmailToConfigured: Boolean(testEmailTo),
    maskedTestEmailTo: testEmailTo ? maskEmail(testEmailTo) : null,
    allowSimulatedDemoOutbox: !smtpConfigured,
  };
}

function stripHeaderBreaks(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}

export async function executeSafeTestSend(
  input: SendTestEmailInput
): Promise<SendTestEmailResponse> {
  const syntax = validateEmailSyntax(input.to);
  if (!syntax.valid) {
    return {
      ok: false,
      statusCode: 400,
      error: "Invalid recipient email address format.",
    };
  }

  const recipient = syntax.normalized;
  const protectedEmails = getProtectedDirectoryEmails(
    input.directoryFounders,
    input.directoryStartups
  );

  // Hard block: NEVER allow sending to any startup or founder email in the database
  if (protectedEmails.has(recipient)) {
    return {
      ok: false,
      statusCode: 403,
      error:
        "Safety block: Sending emails to real startup or founder addresses is strictly prohibited in this MVP. Only your own configured TEST_EMAIL_TO address is permitted.",
    };
  }

  const rawTestEmail = process.env.TEST_EMAIL_TO?.trim() || "";
  const parsedTestEmail = rawTestEmail ? validateEmailSyntax(rawTestEmail) : null;
  const configuredTestEmail =
    parsedTestEmail && parsedTestEmail.valid ? parsedTestEmail.normalized : "";
  const smtpConfigured = Boolean(
    process.env.SMTP_HOST?.trim() &&
      process.env.SMTP_USER?.trim() &&
      process.env.SMTP_PASS?.trim()
  );

  // When TEST_EMAIL_TO is configured, enforce exact match for BOTH real and simulated sends
  if (configuredTestEmail) {
    if (recipient !== configuredTestEmail) {
      return {
        ok: false,
        statusCode: 403,
        error:
          "Safety block: Recipient does not match the configured TEST_EMAIL_TO allowlist. Only your verified user-owned TEST_EMAIL_TO address is permitted.",
      };
    }
  } else {
    // TEST_EMAIL_TO is not set in environment variables
    if (smtpConfigured || !input.simulateOnly) {
      return {
        ok: false,
        statusCode: 403,
        error:
          "TEST_EMAIL_TO is not configured in environment variables. Real test sending requires TEST_EMAIL_TO to be set to your own verified address.",
      };
    }

    const demoSelf = input.demoProfileEmail?.trim().toLowerCase();
    if (!demoSelf || recipient !== demoSelf) {
      return {
        ok: false,
        statusCode: 403,
        error:
          "Safety block: Without TEST_EMAIL_TO configured, simulated outbox previews are restricted strictly to your own profile email.",
      };
    }
  }

  const cleanSubject = stripHeaderBreaks(input.subject);
  const cleanFounderName = stripHeaderBreaks(input.founderName);
  const cleanStartupName = stripHeaderBreaks(input.startupName);

  if (!cleanSubject || !input.body.trim()) {
    return {
      ok: false,
      statusCode: 400,
      error: "Email subject and body cannot be empty.",
    };
  }

  const now = new Date().toISOString();

  // Real SMTP test send ONLY when both SMTP_* and TEST_EMAIL_TO are configured and simulateOnly is not forced
  if (smtpConfigured && configuredTestEmail && !input.simulateOnly) {
    try {
      const port = Number(process.env.SMTP_PORT || "587");
      const secure = process.env.SMTP_SECURE === "true" || port === 465;

      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });

      const fromAddress =
        stripHeaderBreaks(
          process.env.SMTP_FROM?.trim() ||
            process.env.SMTP_USER?.trim() ||
            "no-reply@foundrreach.local"
        );

      const info = await transporter.sendMail({
        from: fromAddress,
        to: configuredTestEmail,
        subject: `[FoundrReach Test Send] ${cleanSubject}`,
        text: `${input.body.trim()}\n\n---\nFoundrReach Safety Notice: Sent as a self-addressed test email for founder draft "${cleanFounderName} (${cleanStartupName})".`,
      });

      return {
        ok: true,
        item: {
          id: createId("outbox"),
          draftId: input.draftId ?? null,
          founderId: input.founderId,
          founderName: cleanFounderName,
          startupName: cleanStartupName,
          to: configuredTestEmail,
          subject: cleanSubject,
          body: input.body.trim(),
          deliveryMode: "smtp",
          status: "Sent (Test SMTP)",
          messageId: info.messageId ?? null,
          safetyNote: `Delivered via configured SMTP strictly to allowlisted TEST_EMAIL_TO (${maskEmail(configuredTestEmail)}).`,
          sentAt: now,
        },
      };
    } catch (err) {
      return {
        ok: false,
        statusCode: 502,
        error: `SMTP test delivery failed: ${err instanceof Error ? err.message : "Unknown SMTP error"}`,
      };
    }
  }

  // Simulated Outbox fallback when SMTP is not configured
  return {
    ok: true,
    item: {
      id: createId("outbox"),
      draftId: input.draftId ?? null,
      founderId: input.founderId,
      founderName: cleanFounderName,
      startupName: cleanStartupName,
      to: recipient,
      subject: cleanSubject,
      body: input.body.trim(),
      deliveryMode: "simulated",
      status: "Simulated (Demo Outbox)",
      messageId: null,
      safetyNote:
        "SMTP is not configured. Logged to Simulated Outbox only: no real network email was sent.",
      sentAt: now,
    },
  };
}
