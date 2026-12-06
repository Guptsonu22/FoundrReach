-- ============================================================================
-- FoundrReach Supabase PostgreSQL Schema
-- Migration: 001_initial_schema.sql
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. User Profiles
create table if not exists public.user_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  headline text not null default '',
  education jsonb not null default '[]'::jsonb,
  university text not null default '',
  graduation_year text not null default '',
  years_of_experience numeric not null default 0,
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

-- 2. Researched Startups
create table if not exists public.startups (
  id text primary key,
  slug text not null unique,
  name text not null,
  official_website text not null,
  industry text not null,
  sub_sector text not null default '',
  headquarters text not null,
  india_hub text not null default '',
  description text not null,
  stage text not null,
  funding_summary text not null default '',
  technologies text[] not null default '{}',
  hiring_relevance text not null default '',
  careers_url text,
  public_contact_email text,
  source_urls text[] not null default '{}',
  data_last_checked date not null,
  data_confidence text not null check (data_confidence in ('high', 'medium', 'low')),
  is_sample_seed boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 3. Founders
create table if not exists public.founders (
  id text primary key,
  startup_id text not null references public.startups(id) on delete cascade,
  full_name text not null,
  first_name text not null,
  role text not null,
  public_profile_url text,
  profile_availability text not null check (profile_availability in ('Official Bio', 'Public Reference', 'Unavailable')),
  education_summary text not null default '',
  prior_companies text[] not null default '{}',
  background_summary text not null default '',
  domain_focus text[] not null default '{}',
  public_email text,
  email_availability text not null check (email_availability in ('Public Company Contact Only', 'Public Founder Email', 'Unavailable', 'User Researched')),
  email_verification_status text not null default 'Unknown' check (email_verification_status in ('Unknown', 'Syntax Valid', 'MX Validated', 'Provider Verified', 'Risky')),
  email_discovery_method text not null default 'Unavailable' check (email_discovery_method in ('Official Website', 'Careers Page', 'Public Press / Directory', 'Manual Research', 'Unavailable')),
  email_source_url text,
  mx_records_summary text,
  source_urls text[] not null default '{}',
  data_last_checked date not null,
  data_confidence text not null check (data_confidence in ('high', 'medium', 'low')),
  is_custom boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 4. Email Drafts
create table if not exists public.email_drafts (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  founder_id text not null references public.founders(id) on delete cascade,
  startup_id text not null references public.startups(id) on delete cascade,
  tone text not null check (tone in ('Professional', 'Friendly', 'Direct')),
  subject text not null,
  body text not null,
  word_count integer not null default 0,
  facts_used jsonb not null default '[]'::jsonb,
  warnings text[] not null default '{}',
  is_fallback boolean not null default false,
  status text not null default 'Draft' check (status in ('Draft', 'Ready for review', 'Test sent')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. Test Send Outbox
create table if not exists public.test_email_outbox (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  draft_id text references public.email_drafts(id) on delete set null,
  founder_id text not null references public.founders(id) on delete cascade,
  founder_name text not null,
  startup_name text not null,
  recipient_email text not null,
  subject text not null,
  body text not null,
  delivery_mode text not null check (delivery_mode in ('smtp', 'simulated')),
  status text not null check (status in ('Sent (Test SMTP)', 'Simulated (Demo Outbox)')),
  message_id text,
  safety_note text not null,
  sent_at timestamptz not null default now()
);

-- 6. Outreach Tracking
create table if not exists public.outreach_records (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  founder_id text not null references public.founders(id) on delete cascade,
  startup_id text not null references public.startups(id) on delete cascade,
  status text not null check (status in ('Saved', 'Draft', 'Ready for review', 'Test sent', 'Follow-up planned', 'Replied', 'Archived')),
  notes text not null default '',
  next_follow_up_date date,
  active_draft_id text references public.email_drafts(id) on delete set null,
  timeline jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, founder_id)
);

-- 7. User-verified founder email overrides
create table if not exists public.founder_email_research (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  founder_id text not null references public.founders(id) on delete cascade,
  email text not null,
  source_url text not null,
  discovery_method text not null,
  verification_status text not null,
  mx_records_summary text,
  updated_at timestamptz not null default now(),
  unique(user_id, founder_id)
);

-- 8. User Settings
create table if not exists public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  matching_weights jsonb not null default '{"semantic":0.5,"skills":0.25,"industryInterest":0.15,"locationCareer":0.1}'::jsonb,
  default_email_tone text not null default 'Professional',
  preferred_word_target integer not null default 115,
  enable_local_embeddings boolean not null default true,
  updated_at timestamptz not null default now()
);

-- Row Level Security
alter table public.user_profiles enable row level security;
alter table public.startups enable row level security;
alter table public.founders enable row level security;
alter table public.email_drafts enable row level security;
alter table public.test_email_outbox enable row level security;
alter table public.outreach_records enable row level security;
alter table public.founder_email_research enable row level security;
alter table public.user_settings enable row level security;

-- Public read access for shared startup/founder directory; owner write for user tables
create policy "Startups readable by authenticated or demo" on public.startups
  for select using (is_sample_seed = true or auth.uid() = created_by);
create policy "Users can insert custom startups" on public.startups
  for insert with check (auth.uid() = created_by);

create policy "Founders readable by authenticated" on public.founders
  for select using (is_custom = false or auth.uid() = created_by);
create policy "Users can insert custom founders" on public.founders
  for insert with check (auth.uid() = created_by);

create policy "Own profile only" on public.user_profiles
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Own drafts only" on public.email_drafts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Own outbox only" on public.test_email_outbox
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Own outreach only" on public.outreach_records
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Own email research only" on public.founder_email_research
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Own settings only" on public.user_settings
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Useful indexes
create index if not exists idx_founders_startup_id on public.founders(startup_id);
create index if not exists idx_email_drafts_user_founder on public.email_drafts(user_id, founder_id);
create index if not exists idx_outreach_user_status on public.outreach_records(user_id, status);
create index if not exists idx_outbox_user_sent_at on public.test_email_outbox(user_id, sent_at desc);
