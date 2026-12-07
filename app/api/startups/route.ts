import { NextResponse } from "next/server";
import { requireAuthInLiveMode } from "@/lib/auth/session";
import {
  createCustomStartupAndFounder,
  deleteCustomStartupAndFounder,
  getDirectoryData,
  updateCustomStartupAndFounder,
} from "@/lib/database/repository";
import { createId, slugify } from "@/lib/utils";
import {
  customStartupCreateSchema,
  customStartupUpdateSchema,
} from "@/lib/validation/schemas";
import type { FounderRecord, StartupRecord } from "@/types";

export async function GET(req: Request) {
  try {
    const unauth = await requireAuthInLiveMode();
    if (unauth) return unauth;

    const { searchParams } = new URL(req.url);
    const query = searchParams.get("q")?.trim().toLowerCase() || "";
    const industry = searchParams.get("industry")?.trim().toLowerCase() || "";
    const location = searchParams.get("location")?.trim().toLowerCase() || "";
    const stage = searchParams.get("stage")?.trim().toLowerCase() || "";
    const tech = searchParams.get("tech")?.trim().toLowerCase() || "";

    const { startups, founders, mode } = await getDirectoryData();

    const filteredStartups = startups.filter((s) => {
      if (query) {
        const hay = `${s.name} ${s.description} ${s.industry} ${s.subSector} ${s.technologies.join(" ")}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      if (industry && industry !== "all" && s.industry.toLowerCase() !== industry) {
        return false;
      }
      if (
        location &&
        location !== "all" &&
        !`${s.indiaHub} ${s.headquarters}`.toLowerCase().includes(location)
      ) {
        return false;
      }
      if (stage && stage !== "all" && !s.stage.toLowerCase().includes(stage)) {
        return false;
      }
      if (
        tech &&
        tech !== "all" &&
        !s.technologies.some((t) => t.toLowerCase() === tech)
      ) {
        return false;
      }
      return true;
    });

    const startupIds = new Set(filteredStartups.map((s) => s.id));
    const filteredFounders = founders.filter((f) => startupIds.has(f.startupId));

    return NextResponse.json({
      startups: filteredStartups,
      founders: filteredFounders,
      mode,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load directory" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const unauth = await requireAuthInLiveMode();
    if (unauth) return unauth;

    const body = await req.json();
    const parsed = customStartupCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid startup data" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const today = new Date().toISOString().slice(0, 10);
    const startupId = createId("st_custom");
    const founderId = createId("fnd_custom");
    const firstName = d.founderName.split(/\s+/)[0] || d.founderName;

    const startup: StartupRecord = {
      id: startupId,
      slug: `${slugify(d.startupName)}-${startupId.slice(-4)}`,
      name: d.startupName,
      officialWebsite: d.officialWebsite,
      industry: d.industry,
      subSector: d.subSector || d.industry,
      headquarters: d.headquarters,
      indiaHub: d.headquarters.split(",")[0].trim(),
      description: d.description,
      stage: d.stage,
      fundingSummary: `User-sourced record (${d.stage}).`,
      technologies: d.technologies,
      hiringRelevance: d.hiringRelevance || "Added by user for targeted outreach.",
      careersUrl: null,
      publicContactEmail: null,
      sourceUrls: [d.sourceUrl, d.officialWebsite],
      dataLastChecked: today,
      dataConfidence: "medium",
      verificationStatus: "Partially Verified",
      isSampleSeed: false,
      isDemoData: false,
    };

    const founder: FounderRecord = {
      id: founderId,
      startupId,
      fullName: d.founderName,
      firstName,
      role: d.founderRole,
      publicProfileUrl: d.founderProfileUrl || null,
      profileAvailability: d.founderProfileUrl ? "Public Reference" : "Unavailable",
      educationSummary: null,
      priorCompanies: [],
      backgroundSummary: d.founderBackground.trim(),
      domainFocus: [d.industry, ...(d.technologies.slice(0, 3))],
      publicEmail: null,
      emailAvailability: "Unavailable",
      emailVerificationStatus: "Unknown",
      emailDiscoveryMethod: "Unavailable",
      sourceUrls: [d.sourceUrl],
      dataLastChecked: today,
      dataConfidence: "medium",
      verificationStatus: "Partially Verified",
      isCustom: true,
      isDemoData: false,
    };

    await createCustomStartupAndFounder({ startup, founder });
    return NextResponse.json({ startup, founder }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save custom startup" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const unauth = await requireAuthInLiveMode();
    if (unauth) return unauth;

    const { searchParams } = new URL(req.url);
    const startupId = searchParams.get("id")?.trim();
    if (!startupId) {
      return NextResponse.json({ error: "Startup id is required" }, { status: 400 });
    }

    const result = await deleteCustomStartupAndFounder(startupId);
    if (result === "forbidden_seed") {
      return NextResponse.json(
        { error: "Starter researched startups are read-only and cannot be deleted." },
        { status: 403 }
      );
    }
    if (result === "not_found") {
      return NextResponse.json({ error: "Startup not found" }, { status: 404 });
    }

    return NextResponse.json({ ok: true, id: startupId });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete startup" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const unauth = await requireAuthInLiveMode();
    if (unauth) return unauth;

    const body = await req.json();
    const parsed = customStartupUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid startup update data" },
        { status: 400 }
      );
    }

    const result = await updateCustomStartupAndFounder(parsed.data);
    if (result.status === "forbidden_seed") {
      return NextResponse.json(
        { error: "Starter researched startups are read-only and cannot be modified." },
        { status: 403 }
      );
    }
    if (result.status === "not_found") {
      return NextResponse.json({ error: "Startup not found" }, { status: 404 });
    }

    return NextResponse.json({
      startup: result.startup,
      founder: result.founder,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update startup" },
      { status: 500 }
    );
  }
}
