"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Building2,
  Compass,
  Database,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Send,
  Settings,
  Sparkles,
  UserCheck,
  UserCircle,
  Users,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useFoundrReach } from "@/hooks/use-foundrreach";
import { cn, getInitials } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/onboarding", label: "Onboarding & Resume", icon: UserCheck },
  { href: "/recommendations", label: "AI Matches", icon: Sparkles },
  { href: "/founders", label: "Founders", icon: Users },
  { href: "/startups", label: "Startups", icon: Building2 },
  { href: "/email-studio", label: "Email Studio", icon: Mail },
  { href: "/outreach", label: "Outreach Tracker", icon: Send },
  { href: "/data-sourcing", label: "Data & Email Method", icon: Database },
  { href: "/profile", label: "My Profile", icon: UserCircle },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { mode, user, profile, matchEngineUsed } = useFoundrReach();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between bg-white">
      <div>
        <div className="flex items-center gap-2.5 border-b border-border px-5 py-4">
          <Link
            href="/"
            className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white shadow-sm">
              <Compass className="h-5 w-5 text-blue-400" />
            </span>
            <div>
              <span className="block text-base font-bold tracking-tight text-slate-900">
                FoundrReach
              </span>
              <span className="block text-[11px] font-medium text-slate-500">
                Indian Startup Outreach
              </span>
            </div>
          </Link>
        </div>

        <nav aria-label="Primary Navigation" className="space-y-1 px-3 py-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href ||
              (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex min-h-[42px] items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-blue-50 text-blue-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                )}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    active ? "text-blue-600" : "text-slate-400"
                  )}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-border p-4 space-y-3">
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
          <div className="flex items-center justify-between gap-2">
            <Badge variant={mode === "supabase" ? "success" : "warning"}>
              {mode === "supabase" ? "Supabase Live" : "Demo Mode"}
            </Badge>
            {matchEngineUsed && (
              <span className="text-[10px] font-mono text-slate-500">
                {matchEngineUsed === "all-MiniLM-L6-v2" ? "MiniLM-L6" : "TF-IDF"}
              </span>
            )}
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
            {mode === "demo"
              ? "Sample data & browser persistence. Not persisted to production PostgreSQL."
              : "Connected to Supabase PostgreSQL & Auth."}
          </p>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-semibold text-blue-800">
              {getInitials(profile.fullName || user?.name || "User")}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-slate-900">
                {profile.fullName || user?.name || "Applicant"}
              </p>
              <p className="truncate text-[11px] text-slate-500">
                {profile.email || user?.email || "demo@foundrreach.local"}
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={handleLogout}
            disabled={loggingOut}
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut className="h-4 w-4 text-slate-500" />
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-border bg-white lg:block">
        {navContent}
      </aside>

      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-white px-4 py-3 lg:hidden">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white">
            <Compass className="h-4 w-4 text-blue-400" />
          </span>
          <span className="text-base font-bold text-slate-900">FoundrReach</span>
        </Link>
        <div className="flex items-center gap-2">
          <Badge variant={mode === "supabase" ? "success" : "warning"}>
            {mode === "supabase" ? "Live DB" : "Demo"}
          </Badge>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </Button>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/40"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-border bg-white shadow-xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              className="absolute right-3 top-3 rounded-md p-2 text-slate-500 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
            {navContent}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="lg:pl-64">
        {mode === "demo" && (
          <div className="border-b border-amber-200 bg-amber-50/80 px-4 py-2 text-xs text-amber-900 sm:px-8">
            <span className="font-semibold">Demo Mode Active:</span> Running without external API keys. Outbox test sends are simulated unless{" "}
            <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px]">
              SMTP_*
            </code>{" "}
            and{" "}
            <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px]">
              TEST_EMAIL_TO
            </code>{" "}
            are configured.
          </div>
        )}
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </div>
      </main>
    </div>
  );
}
