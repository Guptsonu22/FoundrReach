"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Building2,
  ChevronDown,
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
import { BrandLogo } from "@/components/layout/brand-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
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
  const { mode, user, profile, matchEngineUsed, startups, founders } =
    useFoundrReach();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const activeNav = useMemo(() => {
    const exact = NAV_ITEMS.find(
      (item) =>
        pathname === item.href ||
        (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`))
    );
    return exact ?? NAV_ITEMS[0];
  }, [pathname]);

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
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <Link
            href="/"
            className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <BrandLogo size="md" subtitle="Indian Startup Outreach" />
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
    <TooltipProvider>
      <div className="min-h-screen bg-background text-foreground">
        {/* Desktop Sidebar */}
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-border bg-white lg:block">
          {navContent}
        </aside>

        {/* Top Navigation Bar (Desktop + Mobile) */}
        <div className="lg:pl-64">
          <header className="sticky top-0 z-30 border-b border-border bg-white/95 backdrop-blur-sm">
            <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
              <div className="flex min-w-0 items-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="lg:hidden"
                  onClick={() => setMobileOpen(true)}
                  aria-label="Open navigation menu"
                >
                  <Menu className="h-5 w-5" />
                </Button>

                <Link href="/" className="lg:hidden">
                  <BrandLogo size="sm" />
                </Link>

                <div className="hidden min-w-0 lg:block">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span>Workspace</span>
                    <span>/</span>
                    <span className="font-medium text-slate-900">
                      {activeNav.label}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    {startups.length} startups and {founders.length} founders indexed
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 sm:gap-3">
                <Link href="/recommendations" className="hidden sm:inline-flex">
                  <Button variant="outline" size="sm">
                    <Sparkles className="h-3.5 w-3.5 text-blue-600" />
                    AI Matches
                  </Button>
                </Link>

                <Link href="/email-studio" className="hidden md:inline-flex">
                  <Button size="sm">
                    <Mail className="h-3.5 w-3.5" />
                    Email Studio
                  </Button>
                </Link>

                {matchEngineUsed && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Badge
                        variant="outline"
                        className="hidden cursor-help font-mono text-[11px] xl:inline-flex"
                      >
                        {matchEngineUsed === "all-MiniLM-L6-v2"
                          ? "MiniLM-L6"
                          : "TF-IDF Fallback"}
                      </Badge>
                    </TooltipTrigger>
                    <TooltipContent>
                      Active similarity scorer: {matchEngineUsed}
                    </TooltipContent>
                  </Tooltip>
                )}

                <Badge variant={mode === "supabase" ? "success" : "warning"}>
                  {mode === "supabase" ? "Live DB" : "Demo"}
                </Badge>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="gap-2 pl-1.5 pr-2"
                      aria-label="Account menu"
                    >
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-100 text-[11px] font-semibold text-blue-800">
                        {getInitials(profile.fullName || user?.name || "User")}
                      </span>
                      <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuLabel>
                      <p className="truncate text-xs font-semibold text-slate-900">
                        {profile.fullName || user?.name || "Applicant"}
                      </p>
                      <p className="truncate font-normal text-[11px] text-slate-500">
                        {profile.email || user?.email || "demo@foundrreach.local"}
                      </p>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild>
                      <Link href="/profile">My Profile</Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/onboarding">Onboarding & Resume</Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/data-sourcing">Data & Email Method</Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/settings">Workspace Settings</Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={handleLogout}
                      disabled={loggingOut}
                      className="text-red-700 focus:bg-red-50 focus:text-red-800"
                    >
                      <LogOut className="h-4 w-4" />
                      {loggingOut ? "Signing out..." : "Sign out"}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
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
          <main>
            {mode === "demo" && (
              <div className="border-b border-amber-200 bg-amber-50/80 px-4 py-2 text-xs text-amber-900 sm:px-6 lg:px-8">
                <span className="font-semibold">Demo Mode Active:</span> Running
                without external API keys. Outbox test sends are simulated unless{" "}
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
      </div>
    </TooltipProvider>
  );
}
