import {
  DEFAULT_APP_SETTINGS,
  DEMO_USER_ID,
  SAMPLE_DEMO_PROFILE,
  SEED_FOUNDERS,
  SEED_STARTUPS,
} from "@/data";
import { getCompatibilityCategory } from "@/lib/scoring/matcher";
import { getServerAuthUser, safeGetCookies } from "@/lib/auth/session";
import {
  getMergedStartupsAndFounders,
  readDemoStore,
  writeDemoStore,
} from "@/lib/database/demo-store";
import {
  createServerSupabaseClient,
  isSupabaseConfigured,
} from "@/lib/database/supabase-client";
import { createId } from "@/lib/utils";
import type {
  AppSettings,
  EmailDraft,
  EmailResearchOverride,
  FounderMatchResult,
  FounderRecord,
  OutreachRecord,
  OutreachStatus,
  OutreachTimelineEvent,
  StartupRecord,
  TestEmailOutboxItem,
  UserProfile,
} from "@/types";

async function resolveContext() {
  const user = await getServerAuthUser();
  if (user?.mode === "supabase" && isSupabaseConfigured()) {
    const cookieStore = await safeGetCookies();
    if (cookieStore) {
      const supabase = await createServerSupabaseClient(cookieStore);
      if (supabase) {
        return { mode: "supabase" as const, user, supabase };
      }
    }
  }
  return { mode: "demo" as const, user, supabase: null };
}

export async function getDirectoryData(): Promise<{
  startups: StartupRecord[];
  founders: FounderRecord[];
  mode: "supabase" | "demo";
}> {
  const ctx = await resolveContext();
  if (ctx.mode === "supabase" && ctx.supabase) {
    const [
      { data: dbStartups, error: startupsErr },
      { data: dbFounders, error: foundersErr },
      { data: researchRows, error: researchErr },
    ] = await Promise.all([
      ctx.supabase.from("startups").select("*"),
      ctx.supabase.from("founders").select("*"),
      ctx.supabase
        .from("founder_email_research")
        .select("*")
        .eq("user_id", ctx.user.id),
    ]);

    if (startupsErr) throw new Error(`Failed to load startups: ${startupsErr.message}`);
    if (foundersErr) throw new Error(`Failed to load founders: ${foundersErr.message}`);
    if (researchErr) throw new Error(`Failed to load contact research: ${researchErr.message}`);

    const startups: StartupRecord[] =
      dbStartups && dbStartups.length > 0
        ? dbStartups.map((row) => ({
            id: row.id,
            slug: row.slug,
            name: row.name,
            officialWebsite: row.official_website,
            industry: row.industry,
            subSector: row.sub_sector ?? "",
            headquarters: row.headquarters,
            indiaHub: row.india_hub ?? "",
            description: row.description,
            stage: row.stage,
            fundingSummary: row.funding_summary ?? "",
            technologies: row.technologies ?? [],
            hiringRelevance: row.hiring_relevance ?? "",
            careersUrl: row.careers_url ?? null,
            publicContactEmail: row.public_contact_email ?? null,
            sourceUrls: row.source_urls ?? [],
            dataLastChecked: row.data_last_checked,
            dataConfidence: row.data_confidence,
            verificationStatus: row.verification_status ?? "Verified Public Source",
            isSampleSeed: row.is_sample_seed,
            isDemoData: Boolean(row.is_demo_data),
          }))
        : SEED_STARTUPS;

    const researchMap = new Map(
      (researchRows ?? []).map((r) => [r.founder_id, r])
    );

    const baseFounders: FounderRecord[] =
      dbFounders && dbFounders.length > 0
        ? dbFounders.map((row) => ({
            id: row.id,
            startupId: row.startup_id,
            fullName: row.full_name,
            firstName: row.first_name,
            role: row.role,
            publicProfileUrl: row.public_profile_url ?? null,
            profileAvailability: row.profile_availability,
            educationSummary: row.education_summary ?? null,
            priorCompanies: row.prior_companies ?? [],
            backgroundSummary: row.background_summary ?? "",
            domainFocus: row.domain_focus ?? [],
            publicEmail: row.public_email ?? null,
            emailAvailability: row.email_availability,
            emailVerificationStatus: row.email_verification_status,
            emailDiscoveryMethod: row.email_discovery_method,
            emailSourceUrl: row.email_source_url ?? null,
            mxRecordsSummary: row.mx_records_summary ?? null,
            sourceUrls: row.source_urls ?? [],
            dataLastChecked: row.data_last_checked,
            dataConfidence: row.data_confidence,
            verificationStatus: row.verification_status ?? "Verified Public Source",
            isCustom: row.is_custom,
            isDemoData: Boolean(row.is_demo_data),
          }))
        : SEED_FOUNDERS;

    const founders = baseFounders.map((f) => {
      const ov = researchMap.get(f.id);
      if (!ov) return f;
      return {
        ...f,
        publicEmail: ov.email,
        emailAvailability: "User Researched" as const,
        emailVerificationStatus: ov.verification_status,
        emailDiscoveryMethod: ov.discovery_method,
        emailSourceUrl: ov.source_url,
        mxRecordsSummary: ov.mx_records_summary ?? f.mxRecordsSummary,
      };
    });

    return { startups, founders, mode: "supabase" };
  }

  const demo = getMergedStartupsAndFounders();
  return { ...demo, mode: "demo" };
}

export async function getUserProfileRecord(): Promise<{
  profile: UserProfile;
  mode: "supabase" | "demo";
}> {
  const ctx = await resolveContext();
  if (ctx.mode === "supabase" && ctx.supabase) {
    const { data, error } = await ctx.supabase
      .from("profiles")
      .select("*")
      .eq("user_id", ctx.user.id)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to load profile: ${error.message}`);
    }

    if (data) {
      return {
        mode: "supabase",
        profile: {
          id: data.id,
          userId: data.user_id,
          fullName: data.full_name,
          email: data.email,
          headline: data.headline,
          education: data.education ?? [],
          university: data.university,
          graduationYear: data.graduation_year,
          yearsOfExperience: Number(data.years_of_experience ?? 0),
          experience: data.experience ?? [],
          previousCompanies: data.previous_companies ?? [],
          skills: data.skills ?? [],
          technologies: data.technologies ?? [],
          projects: data.projects ?? [],
          preferredRoles: data.preferred_roles ?? [],
          preferredLocations: data.preferred_locations ?? [],
          preferredStages: data.preferred_stages ?? [],
          interests: data.interests ?? [],
          careerGoals: data.career_goals,
          resumeFileName: data.resume_file_name,
          resumeParsedAt: data.resume_parsed_at,
          updatedAt: data.updated_at,
        },
      };
    }

    return {
      mode: "supabase",
      profile: {
        ...SAMPLE_DEMO_PROFILE,
        id: createId("prof"),
        userId: ctx.user.id,
        fullName: ctx.user.name,
        email: ctx.user.email,
        headline: "",
        education: [],
        university: "",
        graduationYear: "",
        yearsOfExperience: 0,
        experience: [],
        previousCompanies: [],
        skills: [],
        technologies: [],
        projects: [],
        preferredRoles: [],
        preferredLocations: [],
        preferredStages: [],
        interests: [],
        careerGoals: "",
      },
    };
  }

  const store = readDemoStore();
  return { profile: store.profile, mode: "demo" };
}

export async function saveUserProfileRecord(
  input: Partial<UserProfile>
): Promise<{ profile: UserProfile; mode: "supabase" | "demo" }> {
  const ctx = await resolveContext();
  const now = new Date().toISOString();

  if (ctx.mode === "supabase" && ctx.supabase) {
    const { profile: current } = await getUserProfileRecord();
    const merged: UserProfile = {
      ...current,
      ...input,
      userId: ctx.user.id,
      updatedAt: now,
    };

    const { data, error } = await ctx.supabase
      .from("profiles")
      .upsert(
        {
          user_id: ctx.user.id,
          full_name: merged.fullName,
          email: merged.email,
          headline: merged.headline,
          education: merged.education,
          university: merged.university,
          graduation_year: merged.graduationYear,
          years_of_experience: merged.yearsOfExperience,
          experience: merged.experience,
          previous_companies: merged.previousCompanies,
          skills: merged.skills,
          technologies: merged.technologies,
          projects: merged.projects,
          preferred_roles: merged.preferredRoles,
          preferred_locations: merged.preferredLocations,
          preferred_stages: merged.preferredStages,
          interests: merged.interests,
          career_goals: merged.careerGoals,
          resume_file_name: merged.resumeFileName ?? null,
          resume_parsed_at: merged.resumeParsedAt ?? null,
          updated_at: now,
        },
        { onConflict: "user_id" }
      )
      .select()
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return {
      mode: "supabase",
      profile: {
        ...merged,
        id: data.id,
      },
    };
  }

  const store = readDemoStore();
  const nextProfile: UserProfile = {
    ...store.profile,
    ...input,
    userId: DEMO_USER_ID,
    updatedAt: now,
  };
  writeDemoStore({ ...store, profile: nextProfile });
  return { profile: nextProfile, mode: "demo" };
}

export async function saveComputedMatches(
  matches: FounderMatchResult[]
): Promise<void> {
  const ctx = await resolveContext();
  if (ctx.mode === "supabase" && ctx.supabase) {
    if (matches.length === 0) return;
    const rows = matches.map((m) => ({
      id: `${ctx.user.id}_${m.founder.id}`,
      user_id: ctx.user.id,
      founder_id: m.founder.id,
      startup_id: m.startup.id,
      overall_score: m.score.overall,
      semantic_score: m.score.semantic,
      skill_score: m.score.skills,
      industry_score: m.score.industryInterest,
      location_score: m.score.locationCareer,
      overlapping_skills: m.explanation.overlappingSkills,
      overlapping_interests: m.explanation.overlappingInterests,
      matched_characteristics: m.explanation.matchedCharacteristics,
      explanation: m.explanation.whyRelevant,
      supporting_evidence: m.explanation.supportingEvidence,
      engine_used: m.engineUsed,
      computed_at: m.computedAt,
    }));

    const { error } = await ctx.supabase
      .from("matches")
      .upsert(rows, { onConflict: "user_id,founder_id" });
    if (error) throw new Error(error.message);
    return;
  }

  const store = readDemoStore();
  writeDemoStore({ ...store, matches });
}

export async function getSavedMatches(): Promise<FounderMatchResult[]> {
  const ctx = await resolveContext();
  if (ctx.mode === "supabase" && ctx.supabase) {
    const [{ data, error: matchErr }, { startups, founders }] = await Promise.all([
      ctx.supabase
        .from("matches")
        .select("*")
        .eq("user_id", ctx.user.id)
        .order("overall_score", { ascending: false }),
      getDirectoryData(),
    ]);

    if (matchErr) {
      throw new Error(`Failed to load saved matches: ${matchErr.message}`);
    }

    const founderMap = new Map(founders.map((f) => [f.id, f]));
    const startupMap = new Map(startups.map((s) => [s.id, s]));

    return (data ?? [])
      .map((row): FounderMatchResult | null => {
        const founder = founderMap.get(row.founder_id);
        const startup = startupMap.get(row.startup_id);
        if (!founder || !startup) return null;
        return {
          founder,
          startup,
          score: {
            overall: Number(row.overall_score),
            semantic: Number(row.semantic_score),
            skills: Number(row.skill_score),
            industryInterest: Number(row.industry_score),
            locationCareer: Number(row.location_score),
            compatibilityCategory: getCompatibilityCategory(
              Number(row.overall_score)
            ),
          },
          explanation: {
            whyRelevant: row.explanation,
            overlappingSkills: row.overlapping_skills ?? [],
            overlappingInterests: row.overlapping_interests ?? [],
            matchedCharacteristics: row.matched_characteristics ?? [],
            supportingEvidence: row.supporting_evidence ?? [],
          },
          engineUsed: row.engine_used,
          computedAt: row.computed_at,
        };
      })
      .filter((x): x is FounderMatchResult => Boolean(x));
  }

  return readDemoStore().matches;
}

export async function getUserSettingsRecord(): Promise<AppSettings> {
  const ctx = await resolveContext();
  if (ctx.mode === "supabase" && ctx.supabase) {
    const { data, error } = await ctx.supabase
      .from("user_settings")
      .select("*")
      .eq("user_id", ctx.user.id)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to load user settings: ${error.message}`);
    }

    if (data) {
      return {
        matchingWeights: data.matching_weights ?? DEFAULT_APP_SETTINGS.matchingWeights,
        defaultEmailTone: data.default_email_tone ?? "Professional",
        preferredWordTarget: data.preferred_word_target ?? 115,
        enableLocalEmbeddings: data.enable_local_embeddings ?? true,
      };
    }
    return { ...DEFAULT_APP_SETTINGS };
  }

  return readDemoStore().settings;
}

export async function saveUserSettingsRecord(
  input: Partial<AppSettings>
): Promise<AppSettings> {
  const ctx = await resolveContext();
  const current = await getUserSettingsRecord();
  const next: AppSettings = {
    ...current,
    ...input,
    matchingWeights: {
      ...current.matchingWeights,
      ...(input.matchingWeights ?? {}),
    },
  };

  if (ctx.mode === "supabase" && ctx.supabase) {
    const { error } = await ctx.supabase.from("user_settings").upsert(
      {
        user_id: ctx.user.id,
        matching_weights: next.matchingWeights,
        default_email_tone: next.defaultEmailTone,
        preferred_word_target: next.preferredWordTarget,
        enable_local_embeddings: next.enableLocalEmbeddings,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" }
    );
    if (error) throw new Error(error.message);
    return next;
  }

  const store = readDemoStore();
  writeDemoStore({ ...store, settings: next });
  return next;
}

export async function getDraftsList(): Promise<EmailDraft[]> {
  const ctx = await resolveContext();
  if (ctx.mode === "supabase" && ctx.supabase) {
    const { data, error } = await ctx.supabase
      .from("email_drafts")
      .select("*")
      .eq("user_id", ctx.user.id)
      .order("updated_at", { ascending: false });

    if (error) {
      throw new Error(`Failed to load email drafts: ${error.message}`);
    }

    return (data ?? []).map((row) => ({
      id: row.id,
      founderId: row.founder_id,
      startupId: row.startup_id,
      tone: row.tone,
      subject: row.subject,
      body: row.body,
      wordCount: row.word_count,
      factsUsed: row.facts_used ?? [],
      warnings: row.warnings ?? [],
      isFallback: row.is_fallback,
      status: row.status,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  }

  return readDemoStore().drafts;
}

export async function saveDraftRecord(draft: EmailDraft): Promise<EmailDraft> {
  const ctx = await resolveContext();
  if (ctx.mode === "supabase" && ctx.supabase) {
    const { error } = await ctx.supabase.from("email_drafts").upsert(
      {
        id: draft.id,
        user_id: ctx.user.id,
        founder_id: draft.founderId,
        startup_id: draft.startupId,
        tone: draft.tone,
        subject: draft.subject,
        body: draft.body,
        word_count: draft.wordCount,
        facts_used: draft.factsUsed,
        warnings: draft.warnings,
        is_fallback: draft.isFallback,
        status: draft.status,
        created_at: draft.createdAt,
        updated_at: draft.updatedAt,
      },
      { onConflict: "id" }
    );
    if (error) throw new Error(error.message);
    return draft;
  }

  const store = readDemoStore();
  const idx = store.drafts.findIndex((d) => d.id === draft.id);
  const nextDrafts = [...store.drafts];
  if (idx >= 0) nextDrafts[idx] = draft;
  else nextDrafts.unshift(draft);
  writeDemoStore({ ...store, drafts: nextDrafts });
  return draft;
}

export async function deleteDraftRecord(draftId: string): Promise<void> {
  const ctx = await resolveContext();
  if (ctx.mode === "supabase" && ctx.supabase) {
    const { error } = await ctx.supabase
      .from("email_drafts")
      .delete()
      .eq("id", draftId)
      .eq("user_id", ctx.user.id);
    if (error) throw new Error(error.message);
    return;
  }

  const store = readDemoStore();
  writeDemoStore({
    ...store,
    drafts: store.drafts.filter((d) => d.id !== draftId),
  });
}

export async function getOutboxList(): Promise<TestEmailOutboxItem[]> {
  const ctx = await resolveContext();
  if (ctx.mode === "supabase" && ctx.supabase) {
    const { data, error } = await ctx.supabase
      .from("test_email_outbox")
      .select("*")
      .eq("user_id", ctx.user.id)
      .order("sent_at", { ascending: false });

    if (error) {
      throw new Error(`Failed to load test outbox: ${error.message}`);
    }

    return (data ?? []).map((row) => ({
      id: row.id,
      draftId: row.draft_id,
      founderId: row.founder_id,
      founderName: row.founder_name,
      startupName: row.startup_name,
      to: row.recipient_email,
      subject: row.subject,
      body: row.body,
      deliveryMode: row.delivery_mode,
      status: row.status,
      messageId: row.message_id,
      safetyNote: row.safety_note,
      sentAt: row.sent_at,
    }));
  }

  return readDemoStore().outbox;
}

export async function appendOutboxRecord(
  item: TestEmailOutboxItem
): Promise<TestEmailOutboxItem> {
  const ctx = await resolveContext();
  if (ctx.mode === "supabase" && ctx.supabase) {
    const { error } = await ctx.supabase.from("test_email_outbox").insert({
      id: item.id,
      user_id: ctx.user.id,
      draft_id: item.draftId ?? null,
      founder_id: item.founderId,
      founder_name: item.founderName,
      startup_name: item.startupName,
      recipient_email: item.to,
      subject: item.subject,
      body: item.body,
      delivery_mode: item.deliveryMode,
      status: item.status,
      message_id: item.messageId ?? null,
      safety_note: item.safetyNote,
      sent_at: item.sentAt,
    });
    if (error) throw new Error(error.message);
    return item;
  }

  const store = readDemoStore();
  writeDemoStore({ ...store, outbox: [item, ...store.outbox] });
  return item;
}

export async function getOutreachList(): Promise<OutreachRecord[]> {
  const ctx = await resolveContext();
  if (ctx.mode === "supabase" && ctx.supabase) {
    const [
      { data: savedRows, error: savedErr },
      { data: eventRows, error: eventErr },
    ] = await Promise.all([
      ctx.supabase
        .from("saved_founders")
        .select("*")
        .eq("user_id", ctx.user.id)
        .order("updated_at", { ascending: false }),
      ctx.supabase
        .from("outreach_events")
        .select("*")
        .eq("user_id", ctx.user.id)
        .order("created_at", { ascending: false }),
    ]);

    if (savedErr) throw new Error(`Failed to load saved founders: ${savedErr.message}`);
    if (eventErr) throw new Error(`Failed to load outreach events: ${eventErr.message}`);

    const eventsByFounder = new Map<string, OutreachTimelineEvent[]>();
    for (const evt of eventRows ?? []) {
      const list = eventsByFounder.get(evt.founder_id) ?? [];
      list.push({
        id: evt.id,
        type: evt.event_type,
        description: evt.description,
        timestamp: evt.created_at,
      });
      eventsByFounder.set(evt.founder_id, list);
    }

    return (savedRows ?? []).map((row) => ({
      id: row.id,
      founderId: row.founder_id,
      startupId: row.startup_id,
      status: row.status,
      notes: row.notes ?? "",
      nextFollowUpDate: row.next_follow_up_date,
      activeDraftId: row.active_draft_id,
      timeline: eventsByFounder.get(row.founder_id) ?? [],
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  }

  return readDemoStore().outreach;
}

export async function upsertOutreachRecord(params: {
  founderId: string;
  startupId: string;
  status: OutreachStatus;
  notes?: string;
  nextFollowUpDate?: string | null;
  activeDraftId?: string | null;
  eventDescription?: string;
  eventType?: OutreachRecord["timeline"][number]["type"];
}): Promise<OutreachRecord> {
  const ctx = await resolveContext();
  const now = new Date().toISOString();
  const existingList = await getOutreachList();
  const existing = existingList.find((r) => r.founderId === params.founderId);

  const statusChanged = existing ? existing.status !== params.status : true;
  const notesChanged =
    existing !== undefined &&
    params.notes !== undefined &&
    params.notes !== existing.notes;
  const followUpChanged =
    existing !== undefined &&
    params.nextFollowUpDate !== undefined &&
    (params.nextFollowUpDate ?? null) !== (existing.nextFollowUpDate ?? null);

  let derivedType: OutreachRecord["timeline"][number]["type"] =
    params.eventType ?? "saved";
  let derivedDescription =
    params.eventDescription ?? `Added founder to outreach tracker (${params.status})`;

  if (existing && !params.eventDescription) {
    if (statusChanged) {
      derivedType = params.eventType ?? "status_changed";
      derivedDescription =
        params.status === "Replied"
          ? `Manually marked status as "Replied"`
          : `Updated status to "${params.status}"`;
    } else if (followUpChanged) {
      derivedType = params.eventType ?? "note_added";
      derivedDescription = params.nextFollowUpDate
        ? `Scheduled follow-up for ${params.nextFollowUpDate}`
        : "Cleared follow-up date";
    } else if (notesChanged) {
      derivedType = params.eventType ?? "note_added";
      derivedDescription = "Updated outreach notes";
    } else {
      derivedType = params.eventType ?? "status_changed";
      derivedDescription = `Updated status to "${params.status}"`;
    }
  }

  const event: OutreachTimelineEvent = {
    id: createId("evt"),
    type: derivedType,
    description: derivedDescription,
    timestamp: now,
  };

  const nextRecord: OutreachRecord = existing
    ? {
        ...existing,
        status: params.status,
        notes: params.notes ?? existing.notes,
        nextFollowUpDate:
          params.nextFollowUpDate !== undefined
            ? params.nextFollowUpDate
            : existing.nextFollowUpDate,
        activeDraftId:
          params.activeDraftId !== undefined
            ? params.activeDraftId
            : existing.activeDraftId,
        timeline: [event, ...existing.timeline],
        updatedAt: now,
      }
    : {
        id: createId("out"),
        founderId: params.founderId,
        startupId: params.startupId,
        status: params.status,
        notes: params.notes ?? "",
        nextFollowUpDate: params.nextFollowUpDate ?? null,
        activeDraftId: params.activeDraftId ?? null,
        timeline: [event],
        createdAt: now,
        updatedAt: now,
      };

  if (ctx.mode === "supabase" && ctx.supabase) {
    const [{ error: saveErr }, { error: evtErr }] = await Promise.all([
      ctx.supabase.from("saved_founders").upsert(
        {
          id: nextRecord.id,
          user_id: ctx.user.id,
          founder_id: nextRecord.founderId,
          startup_id: nextRecord.startupId,
          status: nextRecord.status,
          notes: nextRecord.notes,
          next_follow_up_date: nextRecord.nextFollowUpDate ?? null,
          active_draft_id: nextRecord.activeDraftId ?? null,
          created_at: nextRecord.createdAt,
          updated_at: nextRecord.updatedAt,
        },
        { onConflict: "user_id,founder_id" }
      ),
      ctx.supabase.from("outreach_events").insert({
        id: event.id,
        user_id: ctx.user.id,
        founder_id: nextRecord.founderId,
        startup_id: nextRecord.startupId,
        draft_id: nextRecord.activeDraftId ?? null,
        event_type: event.type,
        status: nextRecord.status,
        description: event.description,
        created_at: event.timestamp,
      }),
    ]);

    if (saveErr) throw new Error(saveErr.message);
    if (evtErr) throw new Error(evtErr.message);
    return nextRecord;
  }

  const store = readDemoStore();
  const filtered = store.outreach.filter((r) => r.founderId !== params.founderId);
  writeDemoStore({ ...store, outreach: [nextRecord, ...filtered] });
  return nextRecord;
}

export async function deleteOutreachRecord(founderId: string): Promise<void> {
  const ctx = await resolveContext();
  if (ctx.mode === "supabase" && ctx.supabase) {
    const [{ error: saveErr }, { error: evtErr }] = await Promise.all([
      ctx.supabase
        .from("saved_founders")
        .delete()
        .eq("founder_id", founderId)
        .eq("user_id", ctx.user.id),
      ctx.supabase
        .from("outreach_events")
        .delete()
        .eq("founder_id", founderId)
        .eq("user_id", ctx.user.id),
    ]);
    if (saveErr) throw new Error(saveErr.message);
    if (evtErr) throw new Error(evtErr.message);
    return;
  }

  const store = readDemoStore();
  writeDemoStore({
    ...store,
    outreach: store.outreach.filter((r) => r.founderId !== founderId),
  });
}

export async function saveEmailResearchOverride(
  override: EmailResearchOverride
): Promise<EmailResearchOverride> {
  const ctx = await resolveContext();
  if (ctx.mode === "supabase" && ctx.supabase) {
    const { error } = await ctx.supabase.from("founder_email_research").upsert(
      {
        user_id: ctx.user.id,
        founder_id: override.founderId,
        email: override.email,
        source_url: override.sourceUrl,
        discovery_method: override.discoveryMethod,
        verification_status: override.verificationStatus,
        mx_records_summary: override.mxRecordsSummary ?? null,
        updated_at: override.updatedAt,
      },
      { onConflict: "user_id,founder_id" }
    );
    if (error) throw new Error(error.message);
    return override;
  }

  const store = readDemoStore();
  writeDemoStore({
    ...store,
    emailResearch: {
      ...store.emailResearch,
      [override.founderId]: override,
    },
  });
  return override;
}

export async function createCustomStartupAndFounder(params: {
  startup: StartupRecord;
  founder: FounderRecord;
}): Promise<void> {
  const ctx = await resolveContext();
  if (ctx.mode === "supabase" && ctx.supabase) {
    const { error: stErr } = await ctx.supabase.from("startups").insert({
      id: params.startup.id,
      slug: params.startup.slug,
      name: params.startup.name,
      official_website: params.startup.officialWebsite,
      industry: params.startup.industry,
      sub_sector: params.startup.subSector,
      headquarters: params.startup.headquarters,
      india_hub: params.startup.indiaHub,
      description: params.startup.description,
      stage: params.startup.stage,
      funding_summary: params.startup.fundingSummary,
      technologies: params.startup.technologies,
      hiring_relevance: params.startup.hiringRelevance,
      careers_url: params.startup.careersUrl ?? null,
      public_contact_email: params.startup.publicContactEmail ?? null,
      source_urls: params.startup.sourceUrls,
      data_last_checked: params.startup.dataLastChecked,
      data_confidence: params.startup.dataConfidence,
      verification_status:
        params.startup.verificationStatus ?? "Partially Verified",
      is_sample_seed: false,
      is_demo_data: false,
      created_by: ctx.user.id,
    });
    if (stErr) throw new Error(stErr.message);

    const { error: fnErr } = await ctx.supabase.from("founders").insert({
      id: params.founder.id,
      startup_id: params.founder.startupId,
      full_name: params.founder.fullName,
      first_name: params.founder.firstName,
      role: params.founder.role,
      public_profile_url: params.founder.publicProfileUrl ?? null,
      profile_availability: params.founder.profileAvailability,
      education_summary: params.founder.educationSummary ?? null,
      prior_companies: params.founder.priorCompanies,
      background_summary: params.founder.backgroundSummary,
      domain_focus: params.founder.domainFocus,
      public_email: params.founder.publicEmail ?? null,
      email_availability: params.founder.emailAvailability,
      email_verification_status: params.founder.emailVerificationStatus,
      email_discovery_method: params.founder.emailDiscoveryMethod,
      email_source_url: params.founder.emailSourceUrl ?? null,
      source_urls: params.founder.sourceUrls,
      data_last_checked: params.founder.dataLastChecked,
      data_confidence: params.founder.dataConfidence,
      verification_status:
        params.founder.verificationStatus ?? "Partially Verified",
      is_custom: true,
      is_demo_data: false,
      created_by: ctx.user.id,
    });
    if (fnErr) throw new Error(fnErr.message);
    return;
  }

  const store = readDemoStore();
  writeDemoStore({
    ...store,
    customStartups: [params.startup, ...store.customStartups],
    customFounders: [params.founder, ...store.customFounders],
  });
}

export async function deleteCustomStartupAndFounder(
  startupId: string
): Promise<"deleted" | "forbidden_seed" | "not_found"> {
  const ctx = await resolveContext();
  if (ctx.mode === "supabase" && ctx.supabase) {
    const { data: existing, error: fetchErr } = await ctx.supabase
      .from("startups")
      .select("id, is_sample_seed, created_by")
      .eq("id", startupId)
      .maybeSingle();

    if (fetchErr) throw new Error(fetchErr.message);
    if (!existing) return "not_found";
    if (existing.is_sample_seed) return "forbidden_seed";

    const { error: delErr } = await ctx.supabase
      .from("startups")
      .delete()
      .eq("id", startupId)
      .eq("created_by", ctx.user.id)
      .eq("is_sample_seed", false);

    if (delErr) throw new Error(delErr.message);
    return "deleted";
  }

  const isSeed = SEED_STARTUPS.some((s) => s.id === startupId);
  if (isSeed) return "forbidden_seed";

  const store = readDemoStore();
  const exists = store.customStartups.some((s) => s.id === startupId);
  if (!exists) return "not_found";

  const removedFounderIds = new Set(
    store.customFounders.filter((f) => f.startupId === startupId).map((f) => f.id)
  );
  const nextEmailResearch = { ...store.emailResearch };
  for (const fId of removedFounderIds) {
    delete nextEmailResearch[fId];
  }

  writeDemoStore({
    ...store,
    customStartups: store.customStartups.filter((s) => s.id !== startupId),
    customFounders: store.customFounders.filter((f) => f.startupId !== startupId),
    outreach: store.outreach.filter((o) => o.startupId !== startupId),
    drafts: store.drafts.filter((d) => d.startupId !== startupId),
    matches: store.matches.filter((m) => m.startup.id !== startupId),
    emailResearch: nextEmailResearch,
  });

  return "deleted";
}

export async function updateCustomStartupAndFounder(params: {
  id: string;
  startupName?: string;
  officialWebsite?: string;
  industry?: string;
  subSector?: string;
  headquarters?: string;
  description?: string;
  stage?: string;
  technologies?: string[];
  hiringRelevance?: string;
  sourceUrl?: string;
  founderName?: string;
  founderRole?: string;
  founderBackground?: string;
  founderProfileUrl?: string;
}): Promise<
  | { status: "updated"; startup: StartupRecord; founder: FounderRecord | null }
  | { status: "forbidden_seed" }
  | { status: "not_found" }
> {
  const today = new Date().toISOString().slice(0, 10);
  const ctx = await resolveContext();

  if (ctx.mode === "supabase" && ctx.supabase) {
    const { data: existingSt, error: stFetchErr } = await ctx.supabase
      .from("startups")
      .select("*")
      .eq("id", params.id)
      .maybeSingle();

    if (stFetchErr) throw new Error(stFetchErr.message);
    if (!existingSt) return { status: "not_found" };
    if (existingSt.is_sample_seed) return { status: "forbidden_seed" };

    const nextHq = params.headquarters ?? existingSt.headquarters;
    const nextSite = params.officialWebsite ?? existingSt.official_website;
    const nextSrcUrls = params.sourceUrl
      ? Array.from(new Set([params.sourceUrl, nextSite]))
      : existingSt.source_urls ?? [];

    const { data: updatedSt, error: stUpdErr } = await ctx.supabase
      .from("startups")
      .update({
        name: params.startupName ?? existingSt.name,
        official_website: nextSite,
        industry: params.industry ?? existingSt.industry,
        sub_sector: params.subSector ?? existingSt.sub_sector,
        headquarters: nextHq,
        india_hub: nextHq.split(",")[0].trim(),
        description: params.description ?? existingSt.description,
        stage: params.stage ?? existingSt.stage,
        funding_summary: `User-sourced record (${params.stage ?? existingSt.stage}).`,
        technologies: params.technologies ?? existingSt.technologies,
        hiring_relevance: params.hiringRelevance ?? existingSt.hiring_relevance,
        source_urls: nextSrcUrls,
        data_last_checked: today,
      })
      .eq("id", params.id)
      .eq("created_by", ctx.user.id)
      .select()
      .single();

    if (stUpdErr) throw new Error(stUpdErr.message);

    const { data: existingFn } = await ctx.supabase
      .from("founders")
      .select("*")
      .eq("startup_id", params.id)
      .eq("created_by", ctx.user.id)
      .limit(1)
      .maybeSingle();

    let updatedFounder: FounderRecord | null = null;
    if (existingFn) {
      const nextFullName = params.founderName ?? existingFn.full_name;
      const nextProfileUrl =
        params.founderProfileUrl !== undefined
          ? params.founderProfileUrl || null
          : existingFn.public_profile_url ?? null;
      const { data: fnRow, error: fnErr } = await ctx.supabase
        .from("founders")
        .update({
          full_name: nextFullName,
          first_name: nextFullName.split(/\s+/)[0] || nextFullName,
          role: params.founderRole ?? existingFn.role,
          public_profile_url: nextProfileUrl,
          profile_availability: nextProfileUrl ? "Public Reference" : "Unavailable",
          background_summary:
            params.founderBackground !== undefined
              ? params.founderBackground.trim()
              : existingFn.background_summary ?? "",
          source_urls: params.sourceUrl ? [params.sourceUrl] : existingFn.source_urls ?? [],
          data_last_checked: today,
        })
        .eq("id", existingFn.id)
        .eq("created_by", ctx.user.id)
        .select()
        .single();
      if (fnErr) throw new Error(fnErr.message);
      updatedFounder = {
        id: fnRow.id,
        startupId: fnRow.startup_id,
        fullName: fnRow.full_name,
        firstName: fnRow.first_name,
        role: fnRow.role,
        publicProfileUrl: fnRow.public_profile_url ?? null,
        profileAvailability: fnRow.profile_availability,
        educationSummary: fnRow.education_summary ?? null,
        priorCompanies: fnRow.prior_companies ?? [],
        backgroundSummary: fnRow.background_summary ?? "",
        domainFocus: fnRow.domain_focus ?? [],
        publicEmail: fnRow.public_email ?? null,
        emailAvailability: fnRow.email_availability,
        emailVerificationStatus: fnRow.email_verification_status,
        emailDiscoveryMethod: fnRow.email_discovery_method,
        emailSourceUrl: fnRow.email_source_url ?? null,
        mxRecordsSummary: fnRow.mx_records_summary ?? null,
        sourceUrls: fnRow.source_urls ?? [],
        dataLastChecked: fnRow.data_last_checked,
        dataConfidence: fnRow.data_confidence,
        verificationStatus: fnRow.verification_status ?? "Partially Verified",
        isCustom: fnRow.is_custom,
        isDemoData: Boolean(fnRow.is_demo_data),
      };
    }

    return {
      status: "updated",
      startup: {
        id: updatedSt.id,
        slug: updatedSt.slug,
        name: updatedSt.name,
        officialWebsite: updatedSt.official_website,
        industry: updatedSt.industry,
        subSector: updatedSt.sub_sector ?? "",
        headquarters: updatedSt.headquarters,
        indiaHub: updatedSt.india_hub ?? "",
        description: updatedSt.description,
        stage: updatedSt.stage,
        fundingSummary: updatedSt.funding_summary ?? "",
        technologies: updatedSt.technologies ?? [],
        hiringRelevance: updatedSt.hiring_relevance ?? "",
        careersUrl: updatedSt.careers_url ?? null,
        publicContactEmail: updatedSt.public_contact_email ?? null,
        sourceUrls: updatedSt.source_urls ?? [],
        dataLastChecked: updatedSt.data_last_checked,
        dataConfidence: updatedSt.data_confidence,
        verificationStatus: updatedSt.verification_status ?? "Partially Verified",
        isSampleSeed: false,
        isDemoData: false,
      },
      founder: updatedFounder,
    };
  }

  if (SEED_STARTUPS.some((s) => s.id === params.id)) {
    return { status: "forbidden_seed" };
  }

  const store = readDemoStore();
  const targetStartup = store.customStartups.find((s) => s.id === params.id);
  if (!targetStartup) return { status: "not_found" };

  const nextHq = params.headquarters ?? targetStartup.headquarters;
  const nextSite = params.officialWebsite ?? targetStartup.officialWebsite;
  const nextStartup: StartupRecord = {
    ...targetStartup,
    name: params.startupName ?? targetStartup.name,
    officialWebsite: nextSite,
    industry: params.industry ?? targetStartup.industry,
    subSector: params.subSector ?? targetStartup.subSector,
    headquarters: nextHq,
    indiaHub: nextHq.split(",")[0].trim(),
    description: params.description ?? targetStartup.description,
    stage: params.stage ?? targetStartup.stage,
    fundingSummary: `User-sourced record (${params.stage ?? targetStartup.stage}).`,
    technologies: params.technologies ?? targetStartup.technologies,
    hiringRelevance: params.hiringRelevance ?? targetStartup.hiringRelevance,
    sourceUrls: params.sourceUrl
      ? Array.from(new Set([params.sourceUrl, nextSite]))
      : targetStartup.sourceUrls,
    dataLastChecked: today,
  };

  let nextFounder: FounderRecord | null = null;
  const nextCustomFounders = store.customFounders.map((f) => {
    if (f.startupId !== params.id || nextFounder) return f;
    const fullName = params.founderName ?? f.fullName;
    const profileUrl =
      params.founderProfileUrl !== undefined
        ? params.founderProfileUrl || null
        : f.publicProfileUrl ?? null;
    nextFounder = {
      ...f,
      fullName,
      firstName: fullName.split(/\s+/)[0] || fullName,
      role: params.founderRole ?? f.role,
      publicProfileUrl: profileUrl,
      profileAvailability: profileUrl ? "Public Reference" : "Unavailable",
      backgroundSummary:
        params.founderBackground !== undefined
          ? params.founderBackground.trim()
          : f.backgroundSummary,
      domainFocus: [
        nextStartup.industry,
        ...nextStartup.technologies.slice(0, 3),
      ],
      sourceUrls: params.sourceUrl ? [params.sourceUrl] : f.sourceUrls,
      dataLastChecked: today,
    };
    return nextFounder;
  });

  writeDemoStore({
    ...store,
    customStartups: store.customStartups.map((s) =>
      s.id === params.id ? nextStartup : s
    ),
    customFounders: nextCustomFounders,
  });

  return { status: "updated", startup: nextStartup, founder: nextFounder };
}
