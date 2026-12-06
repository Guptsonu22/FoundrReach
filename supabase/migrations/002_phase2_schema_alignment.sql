-- ============================================================================
-- FoundrReach Supabase PostgreSQL Schema Alignment
-- Migration: 002_phase2_schema_alignment.sql
-- Ensures exact normalized tables:
--   profiles, startups, founders, matches, saved_founders,
--   email_drafts, outreach_events, user_settings
-- with foreign keys, check constraints, indexes, triggers, and RLS.
-- ============================================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. profiles (normalized primary user profile table)
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  headline text not null default '',
  education jsonb not null default '[]'::jsonb,
  university text not null default '',
  graduation_year text not null default '',
  years_of_experience numeric not null default 0 check (years_of_experience >= 0 and years_of_experience <= 60),
  experience jsonb not null default '[]'::jsonb,
  previous_companies text[] not null default '{}',
  skills text[] not null default '{}',
  technologies text[] not null default '{}',
  projects jsonb not null default '[]'::jsonb,
  preferred_roles text[] not null default '{}',
  preferred_locations text[] not null default '{}',
  preferred_stages text[] not null default '{}',
  interests text[] not null default '{}',
  career_goals text not null default '',
  resume_file_name text,
  resume_parsed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Enhance startups with verification_status & demo flag + URL validation
alter table public.startups
  add column if not exists verification_status text not null default 'Verified Public Source'
    check (verification_status in ('Verified Public Source', 'Partially Verified', 'Unverified', 'Demo Sample')),
  add column if not exists is_demo_data boolean not null default false;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'startups_official_website_url_chk'
  ) then
    alter table public.startups
      add constraint startups_official_website_url_chk
      check (official_website ~* '^https?://');
  end if;
end $$;

-- 3. Enhance founders: allow NULL for unknown education_summary, add verification_status & is_demo_data
alter table public.founders
  alter column education_summary drop not null,
  alter column education_summary drop default;

alter table public.founders
  add column if not exists verification_status text not null default 'Verified Public Source'
    check (verification_status in ('Verified Public Source', 'Partially Verified', 'Unverified', 'Demo Sample')),
  add column if not exists is_demo_data boolean not null default false;

-- 4. matches (persisted compatibility scores and explainability evidence)
create table if not exists public.matches (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  founder_id text not null references public.founders(id) on delete cascade,
  startup_id text not null references public.startups(id) on delete cascade,
  overall_score numeric(5,2) not null check (overall_score >= 0 and overall_score <= 100),
  semantic_score numeric(5,2) not null check (semantic_score >= 0 and semantic_score <= 100),
  skill_score numeric(5,2) not null check (skill_score >= 0 and skill_score <= 100),
  industry_score numeric(5,2) not null check (industry_score >= 0 and industry_score <= 100),
  location_score numeric(5,2) not null check (location_score >= 0 and location_score <= 100),
  overlapping_skills text[] not null default '{}',
  overlapping_interests text[] not null default '{}',
  matched_characteristics text[] not null default '{}',
  explanation text not null,
  supporting_evidence text[] not null default '{}',
  engine_used text not null check (engine_used in ('all-MiniLM-L6-v2', 'tfidf-cosine-fallback')),
  computed_at timestamptz not null default now(),
  unique(user_id, founder_id)
);

-- 5. saved_founders (bookmarks + active outreach status & follow-up)
create table if not exists public.saved_founders (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  founder_id text not null references public.founders(id) on delete cascade,
  startup_id text not null references public.startups(id) on delete cascade,
  status text not null default 'Saved'
    check (status in ('Saved', 'Draft', 'Ready for review', 'Test sent', 'Follow-up planned', 'Replied', 'Archived')),
  notes text not null default '',
  next_follow_up_date date,
  active_draft_id text references public.email_drafts(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, founder_id)
);

-- 6. outreach_events (append-only audit timeline per user/founder)
create table if not exists public.outreach_events (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  founder_id text not null references public.founders(id) on delete cascade,
  startup_id text not null references public.startups(id) on delete cascade,
  draft_id text references public.email_drafts(id) on delete set null,
  event_type text not null
    check (event_type in ('saved', 'draft_created', 'draft_updated', 'status_changed', 'test_sent', 'note_added', 'email_researched')),
  status text,
  description text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Validation on user_settings
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'user_settings_word_target_chk'
  ) then
    alter table public.user_settings
      add constraint user_settings_word_target_chk
      check (preferred_word_target >= 50 and preferred_word_target <= 300);
  end if;
end $$;

-- Row Level Security for new tables
alter table public.profiles enable row level security;
alter table public.matches enable row level security;
alter table public.saved_founders enable row level security;
alter table public.outreach_events enable row level security;

drop policy if exists "Own profiles only" on public.profiles;
create policy "Own profiles only" on public.profiles
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Own matches only" on public.matches;
create policy "Own matches only" on public.matches
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Own saved founders only" on public.saved_founders;
create policy "Own saved founders only" on public.saved_founders
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Own outreach events only" on public.outreach_events;
create policy "Own outreach events only" on public.outreach_events
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Updated-at triggers
drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_saved_founders_updated_at on public.saved_founders;
create trigger trg_saved_founders_updated_at
  before update on public.saved_founders
  for each row execute function public.set_updated_at();

drop trigger if exists trg_email_drafts_updated_at on public.email_drafts;
create trigger trg_email_drafts_updated_at
  before update on public.email_drafts
  for each row execute function public.set_updated_at();

drop trigger if exists trg_user_settings_updated_at on public.user_settings;
create trigger trg_user_settings_updated_at
  before update on public.user_settings
  for each row execute function public.set_updated_at();

-- Indexes for fast discovery, filtering, and analytics
create index if not exists idx_startups_industry_hub on public.startups(industry, india_hub);
create index if not exists idx_startups_demo_flag on public.startups(is_demo_data);
create index if not exists idx_founders_verification on public.founders(startup_id, verification_status);
create index if not exists idx_matches_user_score on public.matches(user_id, overall_score desc);
create index if not exists idx_saved_founders_user_status on public.saved_founders(user_id, status);
create index if not exists idx_outreach_events_user_founder on public.outreach_events(user_id, founder_id, created_at desc);
create index if not exists idx_email_drafts_user_status on public.email_drafts(user_id, status);
