import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  FileText,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { BrandLogo } from "@/components/layout/brand-logo";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SEED_FOUNDERS, SEED_STARTUPS } from "@/data";
import { DemoLaunchButton } from "@/features/auth/demo-launch-button";

export default function LandingPage() {
  const uniqueIndustries = new Set(SEED_STARTUPS.map((s) => s.industry)).size;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <BrandLogo size="md" />
          </Link>

          <nav aria-label="Landing Navigation" className="flex items-center gap-1.5 sm:gap-3">
            <a
              href="#pool"
              className="hidden rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 md:inline-block"
            >
              Startup Pool
            </a>
            <a
              href="#workflow"
              className="hidden rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 md:inline-block"
            >
              Workflow
            </a>
            <Link
              href="/login"
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900"
            >
              Sign in
            </Link>
            <Link href="/signup">
              <Button variant="outline" size="sm" className="hidden sm:inline-flex">
                Create account
              </Button>
            </Link>
            <DemoLaunchButton size="sm" label="Launch Demo" />
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <main>
        <section className="border-b border-slate-200 bg-white">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:items-center lg:py-20">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-md border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800">
                <ShieldCheck className="h-3.5 w-3.5" />
                Open-source AI matching, zero paid LLM APIs
              </div>

              <h1 className="mt-5 font-display text-4xl tracking-tight text-slate-900 sm:text-5xl lg:text-[3.4rem] lg:leading-[1.08]">
                Discover founders. Build connections. Get opportunities.
              </h1>

              <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
                FoundrReach extracts your verified resume background, ranks{" "}
                {SEED_FOUNDERS.length} Indian startup founders across{" "}
                {SEED_STARTUPS.length} researched companies by genuine profile
                overlap, and drafts grounded cold emails you review and test-send
                safely to yourself.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <DemoLaunchButton
                  size="lg"
                  label="Open Demo Workspace"
                  redirectTo="/dashboard"
                />
                <Link href="/signup">
                  <Button variant="outline" size="lg" className="w-full sm:w-auto">
                    Sign up with profile
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>

              <div className="mt-8 grid grid-cols-3 gap-4 border-t border-slate-200 pt-6">
                <div>
                  <p className="text-2xl font-bold tabular-nums text-slate-900">
                    {SEED_STARTUPS.length}
                  </p>
                  <p className="text-xs font-medium text-slate-600">
                    Researched Indian startups
                  </p>
                </div>
                <div>
                  <p className="text-2xl font-bold tabular-nums text-slate-900">
                    {SEED_FOUNDERS.length}
                  </p>
                  <p className="text-2xl hidden" />
                  <p className="text-xs font-medium text-slate-600">
                    Verified founder profiles
                  </p>
                </div>
                <div>
                  <p className="text-2xl font-bold tabular-nums text-slate-900">
                    {uniqueIndustries}
                  </p>
                  <p className="text-xs font-medium text-slate-600">
                    Startup sectors covered
                  </p>
                </div>
              </div>
            </div>

            {/* Right: Authentic Product Preview Card (real dataset facts) */}
            <div id="pool" className="lg:col-span-5">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 shadow-soft">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Match Evidence Preview
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-slate-900">
                      Sample Startup Pool (Verified Sources)
                    </p>
                  </div>
                  <Badge variant="blue">Local AI + TF-IDF</Badge>
                </div>

                <div className="mt-4 space-y-3">
                  {[
                    {
                      founder: "Soham Ganatra",
                      role: "Co-Founder & CEO, Composio",
                      hub: "Bengaluru / YC W24",
                      overlap: "TypeScript, Python, AI Agents",
                      status: "Public Contact Listed",
                    },
                    {
                      founder: "Dr. Vivek Raghavan",
                      role: "Co-Founder, Sarvam AI",
                      hub: "Bengaluru / Series B",
                      overlap: "LLMs, Speech AI, Python",
                      status: "Official Bio Verified",
                    },
                    {
                      founder: "Abhishek Nayak",
                      role: "Co-Founder & CEO, Appsmith",
                      hub: "Bengaluru / Series B",
                      overlap: "React, TypeScript, Open Source",
                      status: "Public Contact Listed",
                    },
                  ].map((item) => (
                    <div
                      key={item.founder}
                      className="rounded-xl border border-slate-200 bg-white p-3.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">
                            {item.founder}
                          </p>
                          <p className="text-xs text-slate-600">{item.role}</p>
                        </div>
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                          {item.hub}
                        </span>
                      </div>
                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2">
                        <span className="text-xs text-slate-600">
                          Stack: <strong className="text-slate-800">{item.overlap}</strong>
                        </span>
                        <span className="text-[11px] font-medium text-emerald-700">
                          {item.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50/70 p-3 text-xs leading-relaxed text-blue-900">
                  <strong>Safety Guardrail:</strong> Outbound test sends are restricted
                  exclusively to your configured <code className="font-mono">TEST_EMAIL_TO</code>{" "}
                  address or logged in Simulated Outbox mode.
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Architecture & Workflow Breakdown */}
        <section id="workflow" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              End-to-end outreach workflow built on verified facts
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
              Every recommendation and email paragraph traces back to explicit facts
              from your uploaded resume and researched startup source URLs.
            </p>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <FileText className="h-5 w-5 text-blue-600" />
              <h3 className="mt-4 text-base font-semibold text-slate-900">
                Resume Extraction with Review
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Upload PDF, DOCX, or TXT resumes. Uncertain fields are flagged
                explicitly so you inspect and correct skills, education, and prior
                companies before saving.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <Sparkles className="h-5 w-5 text-blue-600" />
              <h3 className="mt-4 text-base font-semibold text-slate-900">
                Weighted Semantic Matching
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Combines local <code className="font-mono text-xs">all-MiniLM-L6-v2</code>{" "}
                embeddings (with TF-IDF fallback), skill overlap, industry alignment,
                and location fit with full score explainability.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <Mail className="h-5 w-5 text-blue-600" />
              <h3 className="mt-4 text-base font-semibold text-slate-900">
                Grounded Cold-Email Studio
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Generates concise 80 to 150 word drafts in Professional, Friendly, or
                Direct tones, displaying every verified fact used and blocking
                fabricated claims.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <Building2 className="h-5 w-5 text-blue-600" />
              <h3 className="mt-4 text-base font-semibold text-slate-900">
                Researched Indian Startup Pool
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Covers Seed to Growth startups across Bengaluru, Mumbai, Delhi NCR,
                Hyderabad, and Chennai with stored source URLs and last-checked dates.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <Lock className="h-5 w-5 text-emerald-700" />
              <h3 className="mt-4 text-base font-semibold text-slate-900">
                DNS MX Verification & Safe Test Send
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Checks email syntax and real DNS MX records without claiming mailbox
                existence, and restricts test sending strictly to your own{" "}
                <code className="font-mono text-xs">TEST_EMAIL_TO</code>.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <Users className="h-5 w-5 text-blue-600" />
              <h3 className="mt-4 text-base font-semibold text-slate-900">
                Outreach Pipeline & Analytics
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Track Saved, Draft, Ready for review, Test sent, Follow-up planned,
                and manual Replied statuses with timelines, notes, and follow-up dates.
              </p>
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="border-t border-slate-200 bg-white">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-12 sm:flex-row sm:items-center sm:px-6">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                Works out of the box with zero API keys
              </div>
              <h2 className="mt-1 text-xl font-bold text-slate-900">
                Ready to explore the Indian startup founder directory?
              </h2>
            </div>
            <div className="flex flex-wrap gap-3">
              <DemoLaunchButton size="lg" label="Enter Demo Workspace" />
              <Link href="/login">
                <Button variant="outline" size="lg">
                  Sign in
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-[#F8FAFC]">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-4 px-4 py-8 text-xs text-slate-600 sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" />
            <span>Open-source Indian startup founder outreach MVP</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <a href="#pool" className="hover:text-slate-900 hover:underline">
              Startup Pool
            </a>
            <a href="#workflow" className="hover:text-slate-900 hover:underline">
              Workflow
            </a>
            <Link href="/login" className="hover:text-slate-900 hover:underline">
              Sign in
            </Link>
            <Link href="/signup" className="hover:text-slate-900 hover:underline">
              Create account
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
