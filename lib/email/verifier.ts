import dns from "node:dns/promises";
import type { EmailVerificationResult, EmailVerificationStatus } from "@/types";

const EMAIL_REGEX =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/;

const ROLE_PREFIXES = new Set([
  "support",
  "sales",
  "info",
  "contact",
  "hello",
  "careers",
  "jobs",
  "join",
  "admin",
  "team",
  "hr",
  "humancapital",
  "curious",
  "grievances",
  "media",
  "partners",
  "marketing",
]);

const DISPOSABLE_DOMAINS = new Set([
  "mailinator.com",
  "tempmail.com",
  "guerrillamail.com",
  "10minutemail.com",
  "yopmail.com",
  "throwawaymail.com",
]);

export const MX_DISCLAIMER =
  "MX validation confirms the domain accepts mail; it does not prove an individual mailbox exists.";

export function validateEmailSyntax(rawEmail: string): {
  valid: boolean;
  normalized: string;
  localPart: string;
  domain: string;
  isRoleAccount: boolean;
  isDisposableDomain: boolean;
} {
  const normalized = rawEmail.trim().toLowerCase();
  const valid = EMAIL_REGEX.test(normalized) && normalized.length <= 254;
  if (!valid) {
    return {
      valid: false,
      normalized,
      localPart: "",
      domain: "",
      isRoleAccount: false,
      isDisposableDomain: false,
    };
  }

  const [localPart, domain] = normalized.split("@");
  return {
    valid: true,
    normalized,
    localPart,
    domain,
    isRoleAccount: ROLE_PREFIXES.has(localPart),
    isDisposableDomain: DISPOSABLE_DOMAINS.has(domain),
  };
}

export async function lookupMxRecords(domain: string): Promise<{
  hasMx: boolean;
  hosts: string[];
}> {
  if (!domain) return { hasMx: false, hosts: [] };

  try {
    const records = await Promise.race([
      dns.resolveMx(domain),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("DNS MX lookup timed out")), 4000)
      ),
    ]);
    const sorted = [...records]
      .sort((a, b) => a.priority - b.priority)
      .map((r) => r.exchange)
      .filter(Boolean);
    return { hasMx: sorted.length > 0, hosts: sorted };
  } catch {
    return { hasMx: false, hosts: [] };
  }
}

export async function verifyEmailAddress(
  rawEmail: string,
  options?: { skipDns?: boolean }
): Promise<EmailVerificationResult> {
  const checkedAt = new Date().toISOString();
  const syntax = validateEmailSyntax(rawEmail);

  if (!syntax.valid) {
    return {
      email: syntax.normalized,
      syntaxValid: false,
      domain: "",
      hasMxRecords: false,
      mxHosts: [],
      isRoleAccount: false,
      isDisposableDomain: false,
      status: "Risky",
      disclaimer: "Email syntax is invalid.",
      checkedAt,
    };
  }

  if (syntax.isDisposableDomain) {
    return {
      email: syntax.normalized,
      syntaxValid: true,
      domain: syntax.domain,
      hasMxRecords: false,
      mxHosts: [],
      isRoleAccount: syntax.isRoleAccount,
      isDisposableDomain: true,
      status: "Risky",
      disclaimer: "Disposable email domain detected.",
      checkedAt,
    };
  }

  if (options?.skipDns) {
    return {
      email: syntax.normalized,
      syntaxValid: true,
      domain: syntax.domain,
      hasMxRecords: false,
      mxHosts: [],
      isRoleAccount: syntax.isRoleAccount,
      isDisposableDomain: false,
      status: "Syntax Valid",
      disclaimer: MX_DISCLAIMER,
      checkedAt,
    };
  }

  const mx = await lookupMxRecords(syntax.domain);
  let status: EmailVerificationStatus = "Syntax Valid";

  if (mx.hasMx) {
    status = "MX Validated";
  } else {
    status = "Risky";
  }

  // Optional external verifier integration hook (requires user-configured key)
  if (
    process.env.EMAIL_VERIFIER_PROVIDER &&
    process.env.EMAIL_VERIFIER_PROVIDER !== "none" &&
    process.env.EMAIL_VERIFIER_API_KEY
  ) {
    // External API providers are intentionally opt-in; no silent paid calls in MVP.
    status = mx.hasMx ? "MX Validated" : "Syntax Valid";
  }

  return {
    email: syntax.normalized,
    syntaxValid: true,
    domain: syntax.domain,
    hasMxRecords: mx.hasMx,
    mxHosts: mx.hosts,
    isRoleAccount: syntax.isRoleAccount,
    isDisposableDomain: false,
    status,
    disclaimer: MX_DISCLAIMER,
    checkedAt,
  };
}
