"use client";

import React from "react";
import { CheckCircle2, Database, ExternalLink, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useFoundrReach } from "@/hooks/use-foundrreach";

export default function DataSourcingPage() {
  const { startups, founders } = useFoundrReach();

  const publicContactCount = founders.filter((f) => Boolean(f.publicEmail)).length;

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="blue">Transparency & Methodology</Badge>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Startup Database Sourcing & Email Cost Model
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          How our Indian startup database was compiled without scraping against site rules, and what scaling founder email discovery/verification costs per 1,000 contacts.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase text-slate-500">
              Startups Verified
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold tabular-nums text-slate-900">
              {startups.length}
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Seed to Growth teams across 6 Indian tech hubs
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase text-slate-500">
              Founders Indexed
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold tabular-nums text-slate-900">
              {founders.length}
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Real roles, backgrounds, and stored source URLs
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase text-slate-500">
              Public Contacts Listed
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold tabular-nums text-slate-900">
              {publicContactCount}
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Zero guessed or fabricated personal emails
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Database className="h-5 w-5 text-blue-600" />
            <CardTitle>1. Data Sourcing Principles & Selection Criteria</CardTitle>
          </div>
          <CardDescription>
            Curated manually from public sources checked on 2026-12-06
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm leading-relaxed text-slate-700">
          <p>
            Startups were selected across high-craft Indian engineering and product ecosystems (AI Infrastructure, Developer Tools, FinTech, SpaceTech, CleanTech/EV, HealthTech, EdTech, and Robotics) that actively hire early-career builders and founding engineers.
          </p>
          <ul className="list-disc space-y-1.5 pl-5 text-xs text-slate-700">
            <li>
              <strong>Primary Sources:</strong> Official startup websites, official careers/contact pages (e.g.{" "}
              <code className="font-mono">sarvam.ai/careers</code>,{" "}
              <code className="font-mono">composio.dev/contact</code>,{" "}
              <code className="font-mono">pixxel.space</code>,{" "}
              <code className="font-mono">agnikul.in</code>), and public accelerator/investor directories (Y Combinator, Peak XV, 3one4 Capital, Accel).
            </li>
            <li>
              <strong>No Unethical Scraping:</strong> No automated scraping bypassing robots rules, login walls, or rate limits was performed.
            </li>
            <li>
              <strong>Strict Honesty:</strong> Where personal founder emails are not publicly published, the record explicitly displays{" "}
              <Badge variant="outline">Unavailable</Badge> rather than guessing patterns like <code className="font-mono">first@domain.com</code>.
            </li>
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>2. Cost Analysis per 1,000 Founder Contacts (Sourced Pricing, Accessed Dec 2026)</CardTitle>
          <CardDescription>
            Separating Discovery Credits, Verification Credits, Enrichment Costs, and Manual Research Time
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                  <th className="p-3 font-semibold">Cost Component</th>
                  <th className="p-3 font-semibold">Lean / Free-First Pipeline</th>
                  <th className="p-3 font-semibold">Commercial API Pipeline (Hunter + NeverBounce)</th>
                  <th className="p-3 font-semibold">All-in-One B2B Database (Apollo.io)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                <tr>
                  <td className="p-3 font-medium text-slate-900">1. Discovery Credits (1,000 founders)</td>
                  <td className="p-3">$0 (Official team/careers pages + YC/VC directories)</td>
                  <td className="p-3">$49/mo Hunter Starter (2,000 credits/mo; 1 credit = 1 email find) = ~$24.50 amortized</td>
                  <td className="p-3">$49/mo Basic annual (2,500 credits/mo; 1 credit = 1 email unlock) = ~$19.60 amortized</td>
                </tr>
                <tr>
                  <td className="p-3 font-medium text-slate-900">2. Verification Credits (1,000 checks)</td>
                  <td className="p-3">$0 (RFC syntax + live Node DNS MX lookup + catch-all caution)</td>
                  <td className="p-3">$8.00 PAYG via NeverBounce (1,000 credits) or $3.90/1k via MillionVerifier ($39 min 10k pack)</td>
                  <td className="p-3">Included in email unlock, plus optional $8/1k NeverBounce secondary check</td>
                </tr>
                <tr>
                  <td className="p-3 font-medium text-slate-900">3. Enrichment Costs</td>
                  <td className="p-3">$0 (Public press, Crunchbase summaries, GitHub/blog bios)</td>
                  <td className="p-3">$0 to $15 (role/title verification via public search)</td>
                  <td className="p-3">Included for company/role metadata; phone numbers cost ~8 credits extra</td>
                </tr>
                <tr>
                  <td className="p-3 font-medium text-slate-900">4. Manual Research Time</td>
                  <td className="p-3">~3 to 4 min/founder (~50 to 65 hours per 1,000 contacts)</td>
                  <td className="p-3">~4 to 8 hours QA & source-checking per 1,000 contacts</td>
                  <td className="p-3">~3 to 5 hours spot-checking bounce risk & founder roles</td>
                </tr>
                <tr className="bg-blue-50/60 font-semibold text-slate-900">
                  <td className="p-3">Estimated Direct Tool Cost / 1,000 Founders</td>
                  <td className="p-3">$0 cash (high manual research time)</td>
                  <td className="p-3">~$28.40 to $57.00 depending on monthly vs PAYG tier</td>
                  <td className="p-3">~$27.60 to $49.00/mo seat + optional $8 verification</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950 flex items-start gap-2">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <div>
              <strong>Important Verification Distinction:</strong> DNS MX lookup (built into FoundrReach at $0) verifies that a domain accepts email. Commercial SMTP-handshake verifiers (NeverBounce, ZeroBounce, MillionVerifier) test mailbox responsiveness, though catch-all startup domains (like Google Workspace accept-all) still return &ldquo;accept-all / unknown&rdquo; rather than 100% certainty.
            </div>
          </div>

          <div className="flex flex-wrap gap-4 text-xs text-slate-600 pt-1">
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
              Pricing sources checked Dec 2026:
            </span>
            <a
              href="https://hunter.io/pricing"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-primary hover:underline"
            >
              Hunter.io Pricing <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href="https://www.apollo.io/pricing"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-primary hover:underline"
            >
              Apollo.io Pricing <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href="https://neverbounce.com/pricing"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-primary hover:underline"
            >
              NeverBounce Pricing <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href="https://www.zerobounce.net/email-validation-pricing"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-primary hover:underline"
            >
              ZeroBounce Pricing <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
